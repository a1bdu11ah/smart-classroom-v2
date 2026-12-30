import React, { useRef, useState } from 'react';
import { Activity, ArrowRight, CalendarDays, LoaderCircle, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, Presentation, ShieldCheck, TrendingUp, Users } from 'lucide-react';
import '@fontsource-variable/inter/wght.css';
import './login.css';

const showDemos = import.meta.env.MODE === 'demo' || import.meta.env.MODE === 'development';
const demos = [['Admin', ShieldCheck], ['Teacher', Presentation], ['Student', GraduationCap]];

function DashboardPreview() {
  return <div className="cs-preview" aria-hidden="true">
    <div className="cs-preview-title"><span className="cs-mark"/> Workspace <span>/</span> Overview</div>
    <article className="cs-tile cs-attendance"><h2><Users size={15}/> Attendance</h2>
      <div className="cs-stat"><strong>96<span>%</span></strong><TrendingUp size={22}/></div>
      <div className="cs-meter"><i/></div></article>
    <article className="cs-tile cs-schedule"><h2><CalendarDays size={15}/> Class schedule</h2>
      <div><time>09:00</time><b>Design systems</b></div><div><time>10:30</time><b>Applied analytics</b></div></article>
    <article className="cs-tile cs-analytics"><div><h2><Activity size={15}/> Learning analytics</h2><b>Student progress</b></div>
      <div className="cs-bars" aria-hidden="true">{[38,52,45,68,57,79,95].map(h => <i key={h} style={{height:h+'%'}}/>)}</div></article>
    <div className="cs-assignment"><span>Next assignment</span> Research journal <time>Due Friday</time></div>
  </div>;
}

export default function Login({ onLogin, message }) {
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState('');
  const lock = useRef(false);
  async function signIn(credentials, label) {
    if (lock.current) return;
    lock.current = true;
    setPending(label);
    try { await onLogin(credentials); }
    finally { lock.current = false; setPending(''); }
  }
  return <main className="cs-login"><div className="cs-shell">
    <section className="cs-intro"><div className="cs-brand"><span aria-hidden="true" className="cs-mark"/>SmartClass</div>
      <div className="cs-heading"><div className="cs-product">THE INTELLIGENT CLASSROOM</div>
        <h1>Make room <br/>for learning.</h1><p>One connected workspace for smarter teaching, learning and classroom management.</p></div>
      <DashboardPreview/>
    </section>
    <section className="cs-card" aria-labelledby="signin-title">
      <h2 id="signin-title">Welcome back</h2><p>Sign in to your SmartClass workspace.</p>
      <form onSubmit={e => { e.preventDefault(); signIn(Object.fromEntries(new FormData(e.currentTarget)), 'Sign in'); }}>
        <label htmlFor="cs-email">Email address</label>
        <div className="cs-input"><Mail/><input id="cs-email" name="email" type="email" autoComplete="username" placeholder="you@school.edu" required/></div>
        <label htmlFor="cs-password">Password</label>
        <div className="cs-input"><LockKeyhole/><input id="cs-password" name="password" type={visible?'text':'password'} autoComplete="current-password" placeholder="Enter your password" required/>
          <button type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></div>
        {message && <p className="cs-error" role="alert">{message}</p>}
        <button className="cs-submit" disabled={!!pending}>{pending?'Signing in…':'Sign in'}{pending?<LoaderCircle className="cs-spinner" size={17}/>:<ArrowRight size={17}/>}</button>
      </form>
      {showDemos && <><div className="cs-divider">Demo accounts</div>
      <div className="cs-roles">{demos.map(([role, Icon]) => <button disabled={!!pending} key={role} onClick={()=>signIn({email:role.toLowerCase()+'@fym.test',password:'Demo12345!'},role)}>
        {pending===role?<LoaderCircle className="cs-spinner" size={16}/>:<Icon size={16}/>} {role}</button>)}</div></>}
    </section>
  </div></main>;
}


