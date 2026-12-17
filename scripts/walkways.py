"""Build the local pedestrian graph with pyosmium and a Geofabrik HK extract.
Usage: python scripts/walkways.py hong-kong.osm.pbf > src/web/atlas/walkways.json
"""
import collections, json, osmium, sys

points, edges = {}, []
adj = collections.defaultdict(set)
ways = (osmium.FileProcessor(sys.argv[1], osmium.osm.NODE | osmium.osm.WAY)
        .with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(osmium.filter.KeyFilter('highway')))
for way in ways:
    tags = way.tags
    # Some pavements are tagged on the street itself instead of separate ways.
    street = tags.get('highway')
    pavement = ((street in ('residential','unclassified','tertiary') and tags.get('sidewalk') not in ('no','none','separate'))
                or (street in ('primary','secondary') and tags.get('sidewalk') in ('both','left','right','yes')))
    if not pavement and tags.get('highway') not in ('pedestrian', 'footway', 'steps', 'path', 'living_street'):
        continue
    if tags.get('motorroad') == 'yes' or tags.get('area') == 'yes' or tags.get('indoor') == 'yes' or tags.get('foot', tags.get('access','yes')) not in ('yes','designated','permissive','official'):
        continue
    prev = None
    for n in way.nodes:
        if not n.location.valid() or not (22.315 < n.lat < 22.330 and 114.153 < n.lon < 114.171):
            prev = None
            continue
        points[n.ref] = (round(n.lat,7), round(n.lon,7))
        if prev is not None and prev != n.ref:
            adj[prev].add(n.ref)
            adj[n.ref].add(prev)
            edges.append((prev,n.ref,tags.get('highway')=='steps',tags.get('oneway:foot','no')))
        prev = n.ref

# Ignore isolated fragments inside buildings, etc.
remaining = set(adj)
main = set()
while remaining:
    stack = [remaining.pop()]
    found = set(stack)
    while stack:
        for other in adj[stack.pop()] & remaining:
            remaining.remove(other)
            found.add(other)
            stack.append(other)
    if len(found) > len(main):
        main = found
ids = {ref:i for i,ref in enumerate(sorted(main))}
links = []
for a,b,stairs,oneway in edges:
    if a not in main: continue
    if oneway == '-1': a,b = b,a
    links.append([ids[a],ids[b],int(stairs) + 2*int(oneway in ('yes','1','-1'))])
print(len(points),len(main),len(links),file=sys.stderr)
json.dump(dict(credit='© OpenStreetMap contributors, ODbL 1.0, Geofabrik Hong Kong 2026-12-14, https://www.openstreetmap.org/copyright',
               nodes=[points[k] for k in ids],edges=links),sys.stdout,separators=(',',':'))
