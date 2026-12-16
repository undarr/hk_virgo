import { artwork } from '../web/art';
import { Icon } from './Instrument';
import { caseGroups as groups, puzzles } from './puzzles';
import './case-file.css';

function Watch({time}) {
  const [h,m]=time.split(':').map(Number);
  return <svg className="pocket-dial" aria-hidden="true" viewBox="-30 -30 60 60">
    <circle r="29" fill="#392216" stroke="#eba850" strokeWidth="1.5"/>
    <circle r="26" fill="#f8dfaa" stroke="#aa6826" strokeWidth="2.5"/>
    <circle r="22" fill="none" stroke="#604122" strokeWidth="2.5" strokeDasharray=".6 1.704"/>
    <circle r="20" fill="none" stroke="#492410" strokeWidth="4" strokeDasharray="1.5 8.972" strokeDashoffset=".75"/>
    <path transform={'rotate('+(30*h+.5*m)+')'} d="M0-15 2-9 1 4H-1L-2-9Z" fill="#291907"/>
    <path transform={'rotate('+(6*m)+')'} d="M0-20 1.5-14 1 5H-1L-1.5-14Z" fill="#8b2e1d"/>
    <circle r="2" fill="#c5893c" stroke="#421b0d"/>
  </svg>;
}

function Witness({id}) {
  return <svg className="witness" viewBox="0 0 64 52" aria-hidden="true" fill="#392217">
    {id===2 && <path d="M20 9Q33-6 44 9C52 16 46 30 55 38L42 45H18L9 39Q16 32 16 21Z"/>}
    {id===4 && <path d="M13 24Q4 17 11 12Q10 5 17 6Q18 0 25 3Q31-3 36 2Q45-1 47 5Q55 4 54 11Q62 17 54 23Q57 31 47 32H17Q9 32 13 24Z"/>}
    <path d="M5 51Q6 40 17 38L25 35V29H39V35L48 38Q58 41 59 51Z"/>
    <path d="M21 35 32 40 43 35 37 51H27Z" fill="#f5d89f"/>
    <path d="M23 33 32 39 41 33 43 38 38 44 32 40 26 44 21 38Z" stroke="#392217" fill="#fff0c6"/>
    <path d="M18 38 25 51M46 38 39 51" stroke="#c8965a" fill="none"/>
    <path d="M20 16Q19 5 32 5T44 17V21Q49 20 44 27Q42 28 42 29Q38 37 32 37T22 29Q18 28 18 21L20 22Z" fill="#ffebbb" stroke="#392217" strokeWidth="1.6"/>
    <path d="M21 19Q24 14 34 13L29 26 31 28 25 30Z" fill="#b57939" opacity=".29"/>
    <path d="M23 21 28 20M36 20 41 21M32 22 31 27 33 27M29 31Q32 32 35 31" stroke="#573210" fill="none" strokeLinecap="round"/>
    <circle cx="26" cy="23" r="1.15"/><circle cx="38" cy="23" r="1.15"/>
    {id===1 && <>
      <path d="M15 17Q16 3 32 3T49 17L53 18V21Q32 18 11 21V18Z"/>
      <path d="M17 15Q18 7 26 6M28 14 29 3H35L36 14M14 18Q32 15 50 18" fill="none" stroke="#f7d79d" strokeWidth="1.6"/>
      <path d="M18 19 20 29 24 32 22 19M46 19 44 29 40 32 42 19"/>
    </>}
    {id===2 && <path d="M19 32Q14 26 17 16T33 3Q52 4 45 30L42 19Q36 16 33 10Q30 16 22 19Z"/>}
    {id===3 && <>
      <path d="M19 23Q12 17 17 10Q16 5 23 5Q31-2 37 4Q48 3 47 11Q52 17 45 23L42 17Q41 11 37 13L27 14Q22 12 22 18Z" fill="#fffdf0" stroke="#462916" strokeWidth="1.6"/>
      <path d="M18 16Q22 7 28 8M26 10Q35 4 40 9" fill="none" stroke="#bc966d"/>
      <g stroke="#3f2414" fill="none" strokeWidth="1.5"><circle cx="26" cy="23" r="4"/><circle cx="38" cy="23" r="4"/><path d="M30 23H34"/></g>
      <path d="M25 32Q32 26 39 32L32 31Z"/>
    </>}
    {id===4 && <path d="M19 23Q12 10 24 6H38Q53 9 44 23L41 17Q36 19 34 15Q29 20 25 16Z"/>}
  </svg>;
}

function Exhibit({id,x,y}) {
  const flag=id>8;
  const w=flag?83:90,h=flag?63:90;
  return <span aria-hidden="true" className={flag?'case-flag':'case-motif'} style={{
    backgroundImage:'url('+artwork('/'+puzzles[71].file+'.png')+')',
    backgroundSize:84500/w+'% auto',backgroundPosition:(x-w/2)*100/(845-w)+'% '+(y-h/2)*100/(1502-h)+'%',
  }}/>;
}

export default function CaseFile({choices,toggle,time,open}) {
  return <>
    <section className="case-file" aria-label="福澤街案件記錄">
      <button className="set-time" aria-label="設定時間" aria-describedby="case-hour" onClick={()=>open(9)}>
        <Watch time={time}/>
        <span>案發時間</span>
        <time id="case-hour">{time}</time>
        <Icon name="arrow"/>
      </button>
      <div className="case-paper">
        {groups.map(([title,items],row)=>
          <section className="evidence" aria-label={title} key={title}>
            <h2>{title}</h2>
            <div className="evidence-row">
              {items.map(([id,label,x,y])=>{
                const checked=choices.includes(id);
                return <button key={id} className="exhibit" role="checkbox" aria-label={label}
                  aria-checked={checked} onClick={()=>toggle(id)}>
                  {row===0 ? <Witness id={id}/> : <Exhibit id={id} x={x} y={y}/>}
                  {row!==1 && <span>{label}</span>}
                  {checked && <i><Icon name="tick"/></i>}
                </button>;
              })}
            </div>
          </section>
        )}
      </div>
    </section>
    <div className="clue-note">輕按設定時間，其他線索可多選</div>
  </>;
}
