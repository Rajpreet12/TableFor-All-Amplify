import { useEffect, useMemo, useState } from 'react';
import {
  Accessibility, ArrowRight, Bell, CalendarDays, Check,
  CheckCheck, ChevronDown, CircleHelp, Clock3, CookingPot, Heart, Leaf, MapPin,
  Menu, Plus, Search, ShieldCheck, SlidersHorizontal, Sparkles, Users, Utensils,
  X,
} from 'lucide-react';
import { backend } from './lib/backend.js';

function upcomingDate(daysAhead, time) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return `${date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · ${time}`;
}

const seedRequests = [
  {
    id: 'lunch', isSample: true, title: 'Community lunch', date: upcomingDate(2, '12:30 PM'), place: 'Riverside Hall', target: 50,
    needs: [
      { id: 'vegetarian', label: 'Vegetarian', servings: 12 },
      { id: 'halal', label: 'Halal', servings: 8 },
      { id: 'step-free', label: 'Step-free venue', servings: null },
    ],
    offers: [
      { name: 'Green Table Kitchen', initials: 'GT', servings: 20, coverage: [{ needId: 'vegetarian', servings: 10 }], color: 'sage' },
      { name: 'Mei’s Community Meals', initials: 'MC', servings: 14, coverage: [{ needId: 'halal', servings: 8 }, { needId: 'vegetarian', servings: 2 }, { needId: 'step-free', servings: null }], color: 'peach' },
    ],
  },
  {
    id: 'welcome', isSample: true, title: 'Family welcome dinner', date: upcomingDate(4, '5:00 PM'), place: 'Northside Centre', target: 50,
    needs: [
      { id: 'vegetarian', label: 'Vegetarian', servings: 6 },
      { id: 'allergen-info', label: 'Ingredient details requested', servings: null },
      { id: 'child-portions', label: 'Child portions', servings: 10 },
    ],
    offers: [{ name: 'Northside Neighbours', initials: 'NN', servings: 44, coverage: [{ needId: 'vegetarian', servings: 6 }, { needId: 'child-portions', servings: 10 }], color: 'blue' }],
  },
  {
    id: 'seniors', isSample: true, title: 'Warm meals for seniors', date: upcomingDate(5, '11:00 AM'), place: 'Riverside Towers', target: 30,
    needs: [
      { id: 'soft-texture', label: 'Soft texture', servings: 30 },
      { id: 'low-sodium', label: 'Low sodium', servings: 30 },
      { id: 'delivery', label: 'Delivery needed', servings: null },
    ],
    offers: [{ name: 'Riverside Kitchen Co-op', initials: 'RK', servings: 30, coverage: [{ needId: 'soft-texture', servings: 30 }, { needId: 'low-sodium', servings: 30 }, { needId: 'delivery', servings: null }], color: 'lilac' }],
  },
];

const coverageIcons = { vegetarian: Leaf, halal: Heart, 'allergen-info': ShieldCheck, 'soft-texture': CookingPot, 'child-portions': Users };

function readRequests() {
  try {
    const stored = JSON.parse(localStorage.getItem('tableforall.requests') || 'null');
    return Array.isArray(stored) ? stored.map(normalizeRequest) : seedRequests;
  } catch { return seedRequests; }
}

function normalizeRequest(request) {
  const needs = (request.needs || []).map((need, index) => {
    if (typeof need !== 'string') return need;
    const [label, count] = need.split(/\s*·\s*/);
    return { id: `need-${index}`, label, servings: count ? Number(count) : null };
  });
  const offers = (request.offers || []).map((offer) => ({
    ...offer,
    coverage: offer.coverage || (offer.tags || []).map((tag) => {
      const need = needs.find((item) => item.label.toLowerCase().includes(tag.toLowerCase()));
      return need ? { needId: need.id, servings: need.servings } : null;
    }).filter(Boolean),
  }));
  return { ...request, needs, offers };
}

function needProgress(request, need) {
  const covered = request.offers.filter((offer) => (offer.coverage || []).some((item) => item.needId === need.id));
  if (need.servings == null) return { amount: covered.length ? 1 : 0, target: 1, complete: covered.length > 0, label: covered.length ? 'Confirmed' : 'Still needed' };
  const amount = Math.min(need.servings, covered.reduce((sum, offer) => sum + (offer.coverage.find((item) => item.needId === need.id)?.servings || 0), 0));
  return { amount, target: need.servings, complete: amount >= need.servings, label: `${amount} of ${need.servings}` };
}

function requestStatus(request) {
  const needs = request.needs || [];
  const allCovered = needs.length > 0 && needs.every((need) => needProgress(request, need).complete);
  const offered = request.offers.reduce((sum, offer) => sum + offer.servings, 0);
  if (allCovered && offered >= request.target) return 'Covered';
  if (offered > 0 || needs.some((need) => needProgress(request, need).amount > 0)) return 'Nearly covered';
  return 'Needs support';
}

function mapCloudRequests(rows, offers) {
  return rows.map((row) => normalizeRequest({
    id: row.id,
    title: row.title,
    date: new Date(row.event_at).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
    place: row.location_label,
    target: row.servings_needed,
    needs: row.needs,
    notes: row.notes,
    isPublic: row.is_public,
    offers: offers.filter((offer) => offer.request_id === row.id).map((offer) => ({
      id: offer.id, partnerId: offer.partner_id, name: offer.partner_name, initials: offer.partner_name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase(),
      servings: offer.servings, coverage: offer.coverage, createdAt: offer.created_at, color: 'sage',
    })),
  }));
}

function App() {
  const [requests, setRequests] = useState(() => backend ? seedRequests : readRequests());
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(backend));
  const [authMode, setAuthMode] = useState('signin');
  const [authMessage, setAuthMessage] = useState('');
  const [activeTab, setActiveTab] = useState('Overview');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All requests');
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState('');
  const [mobileNav, setMobileNav] = useState(false);

  async function refreshCloudRequests() {
    if (!backend) return;
    const { data: rows, error } = await backend.from('meal_requests').select('*').order('event_at', { ascending: true });
    if (error) throw error;
    let offers = [];
    if (rows?.length) {
      const { data, error: offerError } = await backend.from('partner_offers').select('*').in('request_id', rows.map((row) => row.id));
      if (offerError) throw offerError;
      offers = data || [];
    }
    setRequests([...seedRequests, ...mapCloudRequests(rows || [], offers)]);
  }

  useEffect(() => {
    if (!backend) return undefined;
    let active = true;
    (async () => {
      const [sessionResult] = await Promise.all([backend.auth.getSession(), refreshCloudRequests()]);
      if (active) {
        setSession(sessionResult.data?.session || null);
        setAuthLoading(false);
      }
    })().catch((error) => {
      if (active) {
        setAuthLoading(false);
        notify(`Could not sync community data: ${error.message || 'Please try again.'}`);
      }
    });
    return () => { active = false; };
  }, []);

  const visibleRequests = useMemo(() => requests.filter((request) => {
    const matchesQuery = `${request.title} ${request.place} ${request.needs.map((need) => need.label).join(' ')}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (statusFilter === 'All requests' || requestStatus(request) === statusFilter);
  }), [requests, query, statusFilter]);

  function notify(message) {
    setToast(message);
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(''), 2800);
  }

  function saveRequests(next) {
    localStorage.setItem('tableforall.requests', JSON.stringify(next));
    setRequests(next);
  }

  async function createRequest(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const foodKey = data.get('need');
    const targetServings = Number(data.get('servings'));
    const needServings = Number(data.get('needServings'));
    if (needServings > targetServings) { notify('The servings for this food need can’t exceed the event total.'); return; }
    const foodOption = event.currentTarget.elements.need.selectedOptions[0];
    const needs = [{ id: foodKey, label: foodOption.textContent, servings: needServings }];
    const accessKey = data.get('access');
    if (accessKey) needs.push({ id: accessKey, label: event.currentTarget.elements.access.selectedOptions[0].textContent, servings: null });
    const dateValue = data.get('date');
    const payload = {
      title: data.get('title'), event_at: new Date(dateValue).toISOString(), location_label: data.get('place'),
      servings_needed: targetServings, needs, notes: data.get('notes') || '', is_public: true,
    };
    try {
      let newRequest;
      if (backend) {
        const { data: row, error } = await backend.from('meal_requests').insert(payload).select().single();
        if (error) throw error;
        [newRequest] = mapCloudRequests([row], []);
      } else {
        newRequest = normalizeRequest({ ...payload, id: crypto.randomUUID(), date: new Date(dateValue).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), place: payload.location_label, target: payload.servings_needed, offers: [] });
        saveRequests([newRequest, ...requests]);
      }
      if (backend) setRequests((current) => [newRequest, ...current]);
      setModal(null);
      notify('Request posted. Partners can now offer to help.');
    } catch (error) { notify(`Could not post the request: ${error.message || 'Please try again.'}`); }
  }

  async function addOffer(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const coverage = data.getAll('coverage').map((needId) => ({
      needId,
      servings: selected.needs.find((need) => need.id === needId)?.servings == null ? null : Number(data.get(`coverage_${needId}`)),
    }));
    if (!coverage.length) { notify('Choose at least one community need your offer can cover.'); return; }
    const providerName = data.get('provider');
    const servings = Number(data.get('servings'));
    try {
      let offer;
      if (backend) {
        const { data: row, error } = await backend.from('partner_offers').upsert({ request_id: selected.id, partner_name: providerName, servings, coverage }, { onConflict: 'request_id,partner_id' }).select().single();
        if (error) throw error;
        offer = { id: row.id, name: row.partner_name, initials: row.partner_name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase(), servings: row.servings, coverage: row.coverage, color: 'sage' };
      } else {
        offer = { id: crypto.randomUUID(), name: providerName, initials: providerName.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase(), servings, coverage, color: 'sage' };
      }
      const updated = requests.map((request) => request.id === selected.id ? { ...request, offers: [...request.offers.filter((item) => item.id !== offer.id && !(backend && item.partnerId === session?.user?.id)), offer] } : request);
      if (!backend) saveRequests(updated); else setRequests(updated);
      setSelected(updated.find((request) => request.id === selected.id));
      setModal(null);
      notify('Offer added to the meal plan.');
    } catch (error) { notify(`Could not save the offer: ${error.message || 'Please try again.'}`); }
  }

  async function submitAuth(event) {
    event.preventDefault();
    if (!backend) return;
    const data = new FormData(event.currentTarget);
    setAuthMessage('');
    const result = authMode === 'signin'
      ? await backend.auth.signIn.email({ email: data.get('email'), password: data.get('password') })
      : await backend.auth.signUp.email({ email: data.get('email'), password: data.get('password'), name: data.get('name'), callbackURL: window.location.origin });
    if (result.error) { setAuthMessage(result.error.message || 'We could not sign you in. Check your details and try again.'); return; }
    if (result.data?.session) {
      setSession(result.data.session);
      setAuthMessage('');
      setModal(null);
      notify(authMode === 'signin' ? 'You’re signed in.' : 'Your account is ready.');
    } else {
      setAuthMode('signin');
      setAuthMessage('Check your email for the verification link. After verifying, return here and sign in.');
    }
  }

  async function signOut() {
    if (backend) await backend.auth.signOut();
    setSession(null);
    notify('You’re signed out.');
  }

  function openRequestForm() {
    if (backend && !session) { setAuthMode('signin'); setAuthMessage('Sign in to post a community meal request.'); setModal('auth'); return; }
    setModal('request');
  }

  function openOfferForm() {
    if (backend && selected?.isSample) { notify('That’s an example card. Create a shared request before saving a cloud offer.'); return; }
    if (backend && !session) { setAuthMode('signin'); setAuthMessage('Sign in to make a partner offer.'); setModal('auth'); return; }
    setModal('offer');
  }

  const totalServings = requests.reduce((sum, request) => sum + request.target, 0);
  const coveredServings = requests.reduce((sum, request) => sum + Math.min(request.target, request.offers.reduce((n, offer) => n + offer.servings, 0)), 0);
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const organizerName = session?.user?.name || session?.user?.email?.split('@')[0] || 'Alex';
  const coverageSummary = useMemo(() => {
    const byNeed = new Map();
    requests.forEach((request) => request.needs.forEach((need) => {
      if (need.servings == null) return;
      const current = byNeed.get(need.id) || { id: need.id, label: need.label, requested: 0, covered: 0 };
      current.requested += need.servings;
      current.covered += needProgress(request, need).amount;
      byNeed.set(need.id, current);
    }));
    return [...byNeed.values()].sort((a, b) => (a.covered / a.requested) - (b.covered / b.requested)).slice(0, 3);
  }, [requests]);
  const recentOffers = useMemo(() => requests.filter((request) => !request.isSample).flatMap((request) => request.offers.map((offer) => ({ ...offer, requestTitle: request.title, createdAt: offer.createdAt || '' }))).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3), [requests]);

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#overview" onClick={() => setActiveTab('Overview')}><span className="brand-mark"><Utensils size={18} /></span><span>table<span className="brand-soft">for</span>all</span></a>
      <div className="nav-caption">COMMUNITY HUB</div>
      <nav className="nav-list" aria-label="Main navigation">
        {[
          ['Overview', CookingPot], ['Meal requests', CalendarDays], ['Food partners', Users], ['Community', Heart], ['Impact report', Sparkles],
        ].map(([label, Icon]) => <button key={label} className={`nav-item ${activeTab === label ? 'active' : ''}`} onClick={() => { setActiveTab(label); setMobileNav(false); if (label !== 'Overview') notify(`${label} view is part of the next build milestone.`); }}><Icon size={17} /><span>{label}</span></button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><b>Good food starts here</b><p>Questions about bringing your community to the table?</p><button onClick={() => notify('Reach the community team at hello@tableforall.community')}>Visit help center <ArrowRight size={13} /></button></div>
        <button className="user-card" onClick={() => notify('Organizer profile preview')}><span className="user-avatar">AM</span><span className="user-copy"><b>Alex Morgan</b><small>Community organizer</small></span><ChevronDown size={14} /></button>
      </div>
    </aside>

    <main className="main-area" id="overview">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle navigation"><Menu size={20} /></button>
        <div className="breadcrumbs"><span>Community Hub</span><span className="slash">/</span><b>{activeTab}</b></div>
        <div className="topbar-actions"><span className="demo-pill"><span /> {backend ? 'Shared preview' : 'Browser demo'}</span>{backend && session ? <button className="session-button" onClick={signOut}>Sign out</button> : backend ? <button className="session-button" onClick={() => { setAuthMode('signin'); setAuthMessage(''); setModal('auth'); }} disabled={authLoading}>{authLoading ? 'Checking…' : 'Sign in'}</button> : null}<button className="icon-button notification" aria-label="Notifications" onClick={() => notify('You’re all caught up.') }><Bell size={18} /></button><span className="user-avatar top-avatar">{organizerName.slice(0, 2).toUpperCase()}</span></div>
      </header>

      <div className="content-wrap">
        <div className="intro-line"><span>RIVERSIDE COMMUNITY KITCHEN</span><span className="intro-dot">·</span><span>{today}</span></div>
        <section className="welcome-row"><div><h1>Good morning, {organizerName} <span className="sun">✳</span></h1><p>Let’s make sure there’s room for everyone at the table.</p></div><button className="button button-primary" onClick={openRequestForm}><Plus size={17} /> Create meal request</button></section>

        <section className="stats-grid" aria-label="Community impact">
          <Stat icon={CookingPot} label="Meals coordinated" value="1,248" note="18%" noteText="vs. last month" />
          <Stat icon={CalendarDays} label="Open meal requests" value={String(requests.filter((request) => requestStatus(request) !== 'Covered').length)} note="Live" noteText="requests need food partners" />
          <Stat icon={Users} label="Local food partners" value="24" note="4 new" noteText="partners this month" />
          <Stat icon={Heart} label="Servings matched" value={`${Math.round((coveredServings / Math.max(1, totalServings)) * 100)}%`} note="7%" noteText="more needs covered" />
        </section>

        <div className="dashboard-grid">
          <section className="panel request-panel">
            <div className="panel-heading"><div><h2>Meal requests</h2><p>Match community needs with local food partners.</p></div><button className="text-button" onClick={() => { setQuery(''); setStatusFilter('All requests'); }}>View all <ArrowRight size={14} /></button></div>
            <div className="request-toolbar"><label className="search-box"><Search size={15} /><input aria-label="Search requests" placeholder="Search meal requests" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="select-box"><SlidersHorizontal size={14} /><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All requests</option><option>Needs support</option><option>Nearly covered</option><option>Covered</option></select></label></div>
            <div className="request-list">{visibleRequests.length ? visibleRequests.map((request) => <RequestCard key={request.id} request={request} onOpen={() => setSelected(requests.find((item) => item.id === request.id))} />) : <div className="empty-state"><Search size={20} /><b>No matching requests</b><span>Try a different search or filter.</span></div>}</div>
            <div className="list-footer"><span>Showing {visibleRequests.length} of {requests.length} highlighted requests</span><span className="sample-label">{backend ? 'Sample examples + shared preview data' : 'Sample and local demo data'}</span></div>
          </section>

          <aside className="right-column">
            <section className="impact-card"><div className="impact-kicker"><Sparkles size={14} /> THE TABLE IS GROWING</div><h2>Every serving<br />makes room.</h2><div className="impact-figure">1,248 <span>meals</span></div><p>coordinated by neighbors and local kitchens this month.</p><div className="impact-rule"/><div className="impact-meta"><span>People showing up</span><b>24 local partners</b></div><div className="impact-orbit orbit-one"/><div className="impact-orbit orbit-two"/></section>
            <section className="panel activity-panel"><div className="panel-heading compact"><div><h2>Partner activity</h2><p>{backend ? 'Recent shared offers' : 'Sample community updates'}</p></div><button className="more-button" onClick={() => notify('You’re viewing the latest partner updates.')}>•••</button></div>
              {backend ? (recentOffers.length ? recentOffers.map((offer) => <Activity key={offer.id} icon={CheckCheck} text={<><b>{offer.name}</b> offered {offer.servings} servings for {offer.requestTitle}.</>} time={offer.createdAt ? new Date(offer.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recently'} color="green" />) : <p className="no-activity">Shared partner offers will appear here.</p>) : <><Activity icon={CheckCheck} text={<><b>Green Table Kitchen</b> offered 20 vegetarian servings.</>} time="12 min ago" color="green" /><Activity icon={Heart} text={<><b>Mei’s Community Meals</b> added halal options.</>} time="1 hour ago" color="rose" /><Activity icon={Accessibility} text={<><b>Riverside Hall</b> confirmed step-free access.</>} time="Yesterday" color="blue" /></>}
              {!backend && <button className="activity-link" onClick={() => notify('All recent partner activity is shown.')}>See all activity <ArrowRight size={14} /></button>}
            </section>
            <section className="panel coverage-panel"><div className="panel-heading compact"><div><h2>What’s needed most</h2><p>Lowest serving coverage across requests</p></div><button className="more-button" aria-label="Coverage information" onClick={() => notify('Coverage compares requested servings with partner offers.')}>•••</button></div>
              {coverageSummary.length ? coverageSummary.map(({ id, label, requested, covered }) => { const Icon = coverageIcons[id] || Leaf; return <div className="coverage-item" key={id}><div className="coverage-label"><span><Icon size={14} />{label}</span><small>{covered} of {requested}</small></div><div className="coverage-track"><i style={{ width: `${covered / requested * 100}%` }} /></div></div>; }) : <p className="no-activity">Add requests with serving needs to see a coverage summary.</p>}
              <div className="safety-note"><ShieldCheck size={15} /><span>Confirm ingredients and preparation directly with each food provider.</span></div>
            </section>
          </aside>
        </div>
        <footer className="footnote"><span>TableForAll helps organizers coordinate meals. It does not certify kitchens or verify allergen safety.</span><span><span className="foot-dot"/>Built for the people around your table</span></footer>
      </div>
    </main>

    {selected && <RequestDialog request={selected} onClose={() => setSelected(null)} onOffer={openOfferForm} />}
    {modal === 'auth' && <Modal title={authMode === 'signin' ? 'Welcome back' : 'Join your community'} subtitle={authMode === 'signin' ? 'Sign in to post a meal request or offer servings.' : 'Create a partner or organizer account to coordinate meals.'} onClose={() => { setModal(null); setAuthMessage(''); }}><form onSubmit={submitAuth} className="form-grid">
      {authMode === 'signup' && <Field label="Your name" full><input name="name" required minLength="2" autoComplete="name" placeholder="Name or food organization" /></Field>}
      <Field label="Email address" full><input name="email" type="email" required autoComplete="email" placeholder="you@example.org" /></Field>
      <Field label="Password" full><input name="password" type="password" required minLength="8" autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} placeholder="At least 8 characters" /></Field>
      {authMessage && <div className="form-hint auth-message" role="status">{authMessage}</div>}
      <div className="form-actions"><button type="button" className="button button-light" onClick={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setAuthMessage(''); }}>{authMode === 'signin' ? 'Create an account' : 'I already have an account'}</button><button className="button button-primary" type="submit">{authMode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight size={15} /></button></div>
    </form></Modal>}
    {modal === 'request' && <Modal title="Start a meal request" subtitle="Share what your community needs. Nearby food partners can respond." onClose={() => setModal(null)}><form onSubmit={createRequest} className="form-grid">
      <Field label="Request name" full><input name="title" required placeholder="e.g. Saturday community lunch" /></Field>
      <Field label="Date and time"><input name="date" type="datetime-local" required /></Field>
      <Field label="Servings needed"><input name="servings" type="number" min="1" defaultValue="40" required /></Field>
      <Field label="Community venue" full><input name="place" required placeholder="Venue or neighborhood" /></Field>
      <Field label="Food need"><select name="need"><option value="vegetarian">Vegetarian options</option><option value="halal">Halal options</option><option value="soft-texture">Soft-texture meals</option><option value="child-portions">Child-size portions</option><option value="allergen-info">Ingredient details requested</option></select></Field>
      <Field label="Servings with this need"><input name="needServings" type="number" min="1" defaultValue="12" required /></Field>
      <Field label="Access or delivery" full><select name="access"><option value="">No extra access note</option><option value="step-free">Step-free venue</option><option value="delivery">Delivery needed</option></select></Field>
      <Field label="Notes for food partners" full><textarea name="notes" maxLength="2000" placeholder="Budget, timing, or details that help partners respond" /></Field>
      <div className="form-hint"><ShieldCheck size={15} /> Add food needs for coordination. Ask providers directly about ingredients and preparation.</div>
      <div className="form-actions"><button type="button" className="button button-light" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit">Post request <ArrowRight size={15} /></button></div>
    </form></Modal>}
    {modal === 'offer' && selected && <Modal title="Offer servings" subtitle={`Let the organizer know how you can help with ${selected.title}.`} onClose={() => setModal(null)}><form onSubmit={addOffer} className="form-grid">
      <Field label="Food partner name" full><input name="provider" required placeholder="Your kitchen or organization" /></Field>
      <Field label="Total servings offered"><input name="servings" type="number" min="1" max="5000" required placeholder="20" /></Field>
      <div className="field field-full"><span>Needs this offer covers</span><div className="coverage-picker">{selected.needs.map((need) => <label className="coverage-choice" key={need.id}><span><input type="checkbox" name="coverage" value={need.id} />{need.label}</span>{need.servings != null && <span className="coverage-quantity"><input aria-label={`Servings for ${need.label}`} type="number" name={`coverage_${need.id}`} min="1" max={need.servings} defaultValue={need.servings} /> servings</span>}</label>)}</div></div>
      <div className="form-hint"><ShieldCheck size={15} /> This demo does not verify kitchen credentials or food safety claims.</div>
      <div className="form-actions"><button type="button" className="button button-light" onClick={() => setModal(null)}>Cancel</button><button className="button button-primary" type="submit">Send offer <ArrowRight size={15} /></button></div>
    </form></Modal>}
    {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
  </div>;
}

function Stat({ icon: Icon, label, value, note, noteText }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={16} /></span></div><strong>{value}</strong><div className="stat-note"><span>↗ {note}</span> {noteText}</div></article>;
}

function RequestCard({ request, onOpen }) {
  const offered = request.offers.reduce((sum, offer) => sum + offer.servings, 0);
  const covered = Math.min(100, Math.round((offered / request.target) * 100));
  const status = requestStatus(request);
  const statusClass = status === 'Covered' ? 'covered' : status === 'Nearly covered' ? 'nearly' : 'needs';
  return <article className="request-card"><div className="request-title-row"><div><h3>{request.title}{request.isSample && <span className="example-badge">EXAMPLE</span>}</h3><div className="request-meta"><span><Clock3 size={13} />{request.date}</span><span><MapPin size={13} />{request.place}</span></div></div><span className={`status-chip ${statusClass}`}><span />{status}</span></div>
    <div className="need-tags">{request.needs.map((need) => { const progress = needProgress(request, need); return <span className={`need-tag ${progress.complete ? 'complete' : ''}`} key={need.id}>{need.label} · {progress.label}</span>; })}</div>
    <div className="progress-row"><div className="progress-track"><i style={{ width: `${covered}%` }} /></div><span><b>{Math.min(offered, request.target)}</b> / {request.target} servings</span></div>
    <div className="request-bottom"><div className="offer-stack">{request.offers.slice(0, 3).map((offer) => <span title={offer.name} className={`partner-avatar ${offer.color}`} key={offer.name}>{offer.initials}</span>)}<span className="partner-count">{request.offers.length ? `${request.offers.length} partner${request.offers.length === 1 ? '' : 's'} offering` : 'Waiting for partner offers'}</span></div><button className="text-button detail-button" onClick={onOpen}>Open request <ArrowRight size={14} /></button></div>
  </article>;
}

function Activity({ icon: Icon, text, time, color }) {
  return <div className="activity-row"><span className={`activity-icon ${color}`}><Icon size={14} /></span><div className="activity-copy"><p>{text}</p><small>{time}</small></div></div>;
}

function Field({ label, full, children }) { return <label className={`field ${full ? 'field-full' : ''}`}><span>{label}</span>{children}</label>; }

function Modal({ title, subtitle, onClose, children }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><div><span className="modal-kicker">TABLEFORALL · COMMUNITY MEALS</span><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-button close-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>{children}</section></div>;
}

function RequestDialog({ request, onClose, onOffer }) {
  const covered = request.offers.reduce((sum, offer) => sum + offer.servings, 0);
  return <Modal title={request.title} subtitle={`${request.date} · ${request.place}`} onClose={onClose}><div className="detail-body"><div className="detail-callout"><span className="detail-icon"><CookingPot size={18} /></span><div><b>{Math.max(0, request.target - covered)} servings still needed</b><small>{Math.min(covered, request.target)} of {request.target} currently offered</small></div><span className="detail-percent">{Math.min(100, Math.round(covered / request.target * 100))}%</span></div><div className="detail-section"><h3>Need-by-need coverage</h3><div className="need-progress-list">{request.needs.map((need) => { const progress = needProgress(request, need); return <div className="need-progress-row" key={need.id}><span>{need.label}</span><b className={progress.complete ? 'done' : ''}>{progress.label}</b></div>; })}</div></div><div className="detail-section"><h3>Partner offers <span>{request.offers.length}</span></h3>{request.offers.length ? request.offers.map((offer) => <div className="offer-row" key={offer.id || offer.name}><span className={`partner-avatar ${offer.color}`}>{offer.initials}</span><div><b>{offer.name}</b><small>{offer.coverage.map((item) => { const need = request.needs.find((entry) => entry.id === item.needId); return need ? `${need.label}${item.servings == null ? '' : ` · ${item.servings}`}` : null; }).filter(Boolean).join(' · ') || 'No specific needs listed'}</small></div><strong>{offer.servings} servings</strong></div>) : <p className="no-offers">No partner offers yet. Invite a local food partner to help.</p>}</div><div className="detail-warning"><ShieldCheck size={16} /><span>Menu details are supplied by partners. Confirm ingredients, allergen handling, and preparation directly.</span></div><button className="button button-primary full-button" onClick={onOffer}><Plus size={16} /> Add a partner offer</button></div></Modal>;
}

export default App;
