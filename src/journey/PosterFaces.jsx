import { artwork } from '../web/art';

// The same case artwork is shown at three scales. Only the print inside
// each black frame belongs in the display wall and the illustrated hint.
const prints=[
  {file:'40_mag1',viewBox:'171 330 602 1029',width:942,height:1670},
  {file:'40_mag2',viewBox:'173 355 596 967',width:942,height:1670},
  // The first hint already loads this wall. Its right-hand print has enough
  // resolution for a 3x phone, so avoid fetching the full-screen viewer here.
  {file:'40_2mag',viewBox:'909 246 250 399',width:1260,height:855},
];

export function PosterPrint({index,...props}) {
  const {file,viewBox,width,height}=prints[index];
  return <svg {...props} aria-hidden="true" viewBox={viewBox}
    preserveAspectRatio="xMidYMid slice" overflow="hidden">
    <image href={artwork('/'+file+'.png')} width={width} height={height}/>
  </svg>;
}

// The rightmost print is already part of the original wall.
export default function PosterFaces() {
  return <>
    <PosterPrint index={0} x={94} y={244} width={255} height={436}/>
    <PosterPrint index={1} x={504} y={245} width={248} height={402}/>
  </>;
}
