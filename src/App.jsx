import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, CONSTRUCTION_TEMPLATES, LOCATIONS, categoryIsItem, categoryName, isConstructionCategory, templateById } from './lib/seed.js';

const DEMO_VERSION = 'Demo v1.7';
import { FEE_COVERS, FEE_TAGLINE, feeBreakdown, naira, payments } from './lib/payments.js';
import { STATUS_LABELS, notify, uid, useDb } from './lib/store.js';

const userById = (db, id) => db.users.find((u) => u.id === id);
const initials = (name) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
const tierLabel = (tier) => ['Tier 0, registered', 'Tier 1, payout ready', 'Tier 2, ID verified'][tier] || `Tier ${tier}`;

const ICONS = {
  home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  ticket: 'M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 1 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 1 0 0-4z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  bell: 'M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6v1H5v-1l2-2v-5a5 5 0 0 1 4-4.9V4a1 1 0 0 1 2 0v.1a5 5 0 0 1 4 4.9v5z',
  user: 'M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4 0-8 2-8 5v2h16v-2c0-3-4-5-8-5z',
  wallet: 'M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 0 2H5v9h15a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm14 7.5A1.5 1.5 0 1 0 18.5 16 1.5 1.5 0 0 0 17 14.5z',
  shield: 'M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5zm-1.2 14.6-3.5-3.5 1.4-1.4 2.1 2.1 4.5-4.5 1.4 1.4z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z',
  star: 'm12 2 3 6.6 7 .8-5.2 4.8L18.2 21 12 17.5 5.8 21l1.4-6.8L2 9.4l7-.8z',
  check: 'm9 16.2-3.5-3.5L4 14.2 9 19.2 20 8.2l-1.4-1.4z',
  chevL: 'M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z',
  chevR: 'm8.6 5.4 6.6 6.6-6.6 6.6L10 20l8-8-8-8z',
};
function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

function Carousel({ label, children, className = '' }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const count = Array.isArray(children) ? children.length : 1;
  const scrollTo = (i) => {
    const track = trackRef.current;
    if (!track) return;
    const slide = track.children[Math.max(0, Math.min(i, count - 1))];
    if (slide) track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: 'smooth' });
  };
  const onScroll = () => {
    const track = trackRef.current;
    if (!track || !track.children.length) return;
    const w = track.children[0].offsetWidth + 16;
    setIndex(Math.max(0, Math.min(count - 1, Math.round(track.scrollLeft / w))));
  };
  return (
    <div className={`carousel ${className}`}>
      <div className="carousel-head">
        <span className="carousel-label">{label}</span>
        <span className="carousel-arrows">
          <button type="button" aria-label="Previous" onClick={() => scrollTo(index - 1)}><Icon name="chevL" size={18} /></button>
          <button type="button" aria-label="Next" onClick={() => scrollTo(index + 1)}><Icon name="chevR" size={18} /></button>
        </span>
      </div>
      <div className="carousel-track" ref={trackRef} onScroll={onScroll}>{children}</div>
      {count > 1 && (
        <div className="carousel-dots">
          {Array.from({ length: count }).map((_, i) => (
            <button key={i} type="button" aria-label={`Go to slide ${i + 1}`}
              className={i === index ? 'active' : ''} onClick={() => scrollTo(i)} />
          ))}
        </div>
      )}
    </div>
  );
}

function PageHead({ eyebrow, title, sub, action }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {sub && <p className="muted page-sub">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

function Avatar({ user, size = 40 }) {
  if (!user) return null;
  return (
    <span className="avatar" style={{ width: size, height: size }} aria-hidden="true">
      {initials(user.name)}
    </span>
  );
}

function StatusTag({ status }) {
  return <span className={`status status-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

function FeeTable({ price }) {
  const b = feeBreakdown(price);
  return (
    <div className="fee-table">
      <div><span>Agreed price</span><strong>{naira(b.agreedPrice)}</strong></div>
      <div><span>Creator fee, 7.5 percent</span><span>{naira(b.creatorFee)}</span></div>
      <div className="fee-total"><span>Creator pays into escrow</span><strong>{naira(b.creatorPays)}</strong></div>
      <div><span>Executor fee, 7.5 percent</span><span>{naira(b.executorFee)}</span></div>
      <div className="fee-total"><span>Executor receives on success</span><strong>{naira(b.executorReceives)}</strong></div>
      <div><span>MIDUMAN keeps, 15 percent total</span><span>{naira(b.midumanKeeps)}</span></div>
    </div>
  );
}

function TicketCard({ db, ticket, onOpen }) {
  const creator = userById(db, ticket.creatorId);
  const interest = db.interests.filter((i) => i.ticketId === ticket.id).length;
  const media = (db.media || []).filter((m) => m.ticketId === ticket.id);
  return (
    <article className="card ticket-card" onClick={() => onOpen(ticket.id)}>
      <div className="ticket-card-top">
        <span className="category-label">{categoryName(ticket.category)}</span>
        <StatusTag status={ticket.status} />
      </div>
      {media[0] && <img className="ticket-card-media" src={media[0].url} alt={media[0].caption} loading="lazy" />}
      <h3>{ticket.name}</h3>
      <p className="muted clamp">{ticket.brief}</p>
      <div className="ticket-meta">
        <span className="meta-line"><Icon name="pin" size={15} /> {ticket.executionLocation}{ticket.destination ? ` to ${ticket.destination}` : ''}</span>
        <span>Deadline {ticket.deadline}</span>
      </div>
      <div className="ticket-card-foot">
        <span className="person"><Avatar user={creator} size={28} /> {creator?.name} · <Icon name="star" size={13} /> {creator?.rating} · Tier {creator?.tier}{isNewAccount(creator) ? ' · New account, take care' : ''}</span>
        <span className="interest-count">{interest} interested{media.length ? ` · ${media.length} photos` : ''}</span>
        <strong className="offer">{naira(ticket.agreedPrice || ticket.offerAmount)}</strong>
      </div>
    </article>
  );
}

export default function App() {
  const { db, update, currentUserId, setCurrentUserId, resetDemo } = useDb();
  const [view, setView] = useState({ name: 'home' });
  const [toast, setToast] = useState('');
  const [installEvent, setInstallEvent] = useState(null);
  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setInstallEvent(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);
  const installApp = async () => {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };
  const me = userById(db, currentUserId);
  const myNotifications = db.notifications.filter((n) => n.userId === currentUserId);
  const unread = myNotifications.filter((n) => !n.read).length;

  const go = (name, ticketId = null, extra = {}) => {
    setView({ name, ticketId, ...extra });
    window.scrollTo({ top: 0 });
  };
  const say = (text) => {
    setToast(text);
    setTimeout(() => setToast(''), 3600);
  };

  const navItems = [
    { name: 'home', label: 'Home', icon: 'home' },
    { name: 'feed', label: 'Tickets', icon: 'ticket' },
    { name: 'create', label: 'Post', icon: 'plus' },
    { name: 'wallet', label: 'Wallet', icon: 'wallet' },
    { name: 'notifications', label: 'Alerts', icon: 'bell', badge: unread },
    { name: 'profile', label: 'Account', icon: 'user' },
  ];
  const isActive = (name) =>
    view.name === name || (name === 'feed' && view.name === 'ticket');

  return (
    <div className="app">
      <div className="demo-banner">
        <span className="demo-dot" aria-hidden="true" />
        <span>Demo mode. Accounts, tickets and escrow are simulated in your browser. No real money moves.</span>
        {installEvent && (
          <button className="install-btn" onClick={installApp}>Install MIDUMAN app</button>
        )}
      </div>
      <header className="header">
        <div className="header-inner">
          <button className="logo" onClick={() => go('home')} aria-label="MIDUMAN home">
            <span className="logo-mark">M</span>
            <span className="logo-word">MIDU<span>MAN</span></span>
          </button>
          <nav className="nav" aria-label="Primary">
            {navItems.slice(0, 4).map((item) => (
              <button key={item.name} className={isActive(item.name) ? 'active' : ''} onClick={() => go(item.name)}>
                {item.name === 'create' ? 'Post a ticket' : item.label}
              </button>
            ))}
            {me?.role === 'admin' && (
              <button className={view.name === 'admin' ? 'active' : ''} onClick={() => go('admin')}>Admin</button>
            )}
          </nav>
          <div className="header-actions">
            {me ? (
              <>
                <button
                  className={`icon-btn ${view.name === 'notifications' ? 'active' : ''}`}
                  onClick={() => go('notifications')}
                  aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}
                >
                  <Icon name="bell" size={20} />
                  {unread > 0 && <span className="badge">{unread}</span>}
                </button>
                <button className="person-button" onClick={() => go('profile')} aria-label="Your account">
                  <Avatar user={me} size={34} />
                  <span className="person-meta">
                    <strong>{me.name.split(' ')[0]}</strong>
                    <small>{tierLabel(me.tier).split(',')[0]}</small>
                  </span>
                </button>
                <label className="switcher" title="Demo only, switch who you are acting as">
                  <span>Demo, act as</span>
                  <select value={currentUserId} onChange={(e) => { setCurrentUserId(e.target.value); say('Switched demo account.'); }}>
                    {db.users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}{u.role === 'admin' ? ' (admin)' : ''}</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <button className="btn btn-primary" onClick={() => go('auth')}>Sign in</button>
            )}
          </div>
        </div>
      </header>

      <main>
        {view.name === 'home' && <Home db={db} go={go} />}
        {view.name === 'safety' && <SafetyPage go={go} />}
        {view.name === 'feed' && <Feed key={view.category || 'all'} db={db} go={go} me={me} initialCategory={view.category || 'all'} />}
        {view.name === 'create' && (
          <CreateTicket key={view.templateId || 'blank'} db={db} me={me} update={update} go={go} say={say} initialTemplateId={view.templateId || ''} />
        )}
        {view.name === 'ticket' && (
          <TicketDetail
            key={`${view.ticketId}-${currentUserId}`}
            db={db}
            me={me}
            ticketId={view.ticketId}
            update={update}
            go={go}
            say={say}
            setCurrentUserId={setCurrentUserId}
          />
        )}
        {view.name === 'auth' && (
          <Auth db={db} update={update} setCurrentUserId={setCurrentUserId} go={go} say={say} />
        )}
        {view.name === 'profile' && me && (
          <Profile key={currentUserId} db={db} me={me} update={update} say={say} setCurrentUserId={setCurrentUserId} go={go} resetDemo={resetDemo} />
        )}
        {view.name === 'wallet' && me && <Wallet db={db} me={me} go={go} />}
        {view.name === 'notifications' && me && (
          <Notifications db={db} me={me} update={update} go={go} />
        )}
        {view.name === 'admin' && me?.role === 'admin' && (
          <Admin db={db} update={update} go={go} say={say} />
        )}
        {['create', 'profile', 'wallet', 'notifications'].includes(view.name) && !me && (
          <section className="section narrow">
            <h1>Sign in first</h1>
            <p className="muted">Use a demo account to test the full flow.</p>
            <button className="btn btn-primary" onClick={() => go('auth')}>Go to sign in</button>
          </section>
        )}
      </main>


      <nav className="bottom-nav" aria-label="Mobile">
        {navItems.filter((i) => i.name !== 'wallet').map((item) => (
          <button key={item.name} className={isActive(item.name) ? 'active' : ''} onClick={() => go(item.name)}>
            <span className="bottom-icon">
              <Icon name={item.icon} size={22} />
              {item.badge > 0 && <span className="badge">{item.badge}</span>}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <footer className="footer">
        <div>
          <span className="footer-brand"><span className="logo-mark light">M</span> MIDUMAN</span>
          <p>The middleman between the person who needs it done and the person who is there.</p>
        </div>
        <div>
          <p>Escrow through a licensed payment partner at launch. Demo build, no real payments. {DEMO_VERSION}, 7.5 percent from each side, ticket media evidence and anti-scam safety.</p>
          <button className="link-button" onClick={() => go('safety')}>Safety centre</button>
          <button className="link-button" onClick={() => { resetDemo(); go('home'); say('Demo data reset.'); }}>
            Reset demo data
          </button>
        </div>
      </footer>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}


export const TIER_LIMITS = [50000, 250000, 1000000];
const tierLimit = (user) => TIER_LIMITS[Math.min(2, Math.max(0, user?.tier || 0))];
const MEDIA_STAGES = [
  ['brief', 'Creator brief'],
  ['before', 'Before'],
  ['during', 'During'],
  ['delivery', 'Delivery proof'],
  ['dispute', 'Dispute evidence'],
];
const stageLabel = (stage) => MEDIA_STAGES.find(([id]) => id === stage)?.[1] || stage;
const CATEGORY_TYPICAL_MIN = {
  'travel-carry': 10000, errands: 10000, inspection: 20000, sourcing: 20000,
  supervision: 20000, documents: 8000, 'property-inspection': 50000,
  'construction-supervision': 40000, 'materials-verification': 30000,
};
const isNewAccount = (user) => Boolean(user && (user.completed < 3));
const accountAgeLabel = (user) => (user ? `Joined ${user.joined}` : '');
function trustBreakdown(db, user) {
  if (!user) return { score: 0, parts: [] };
  const disputes = (db.disputes || []).filter((d) => {
    const t = db.tickets.find((x) => x.id === d.ticketId);
    return t && (t.creatorId === user.id || t.acceptedExecutorId === user.id);
  }).length;
  const parts = [
    ['Verification tier', user.tier * 25],
    ['Completed tickets', Math.min(30, user.completed)],
    ['Rating', Math.round(Math.max(0, (user.rating - 4) * 20))],
    ['Verified payout bank', user.bank?.verified ? 10 : 0],
    ['Dispute history', disputes ? -Math.min(15, disputes * 5) : 0],
  ];
  return { score: Math.max(0, Math.min(100, parts.reduce((a, [, v]) => a + v, 0))), parts, disputes };
}
function scanMessage(text) {
  const t = String(text || '');
  const flags = [];
  if (/(?:\+?234|0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}/.test(t)) flags.push('phone number');
  if (/\b\d{10}\b/.test(t)) flags.push('possible bank account number');
  if (/whats\s?app|telegram|wa\.me|t\.me/i.test(t)) flags.push('off-platform chat app');
  if (/@[a-z0-9_.]{3,}/i.test(t)) flags.push('social handle');
  if (/pay\s*(me\s*)?direct|transfer\s+to\s+(my|this)|send\s+to\s+my\s+account|outside\s+miduman|avoid\s+the\s+fee|bank\s+transfer\s+to/i.test(t)) flags.push('off-platform payment request');
  return flags;
}
const isBlocked = (db, blockerId, blockedId) =>
  (db.blocks || []).some((b) => b.blockerId === blockerId && b.blockedId === blockedId);

async function processImageFile(file) {
  if (!file.type.startsWith('image/')) throw new Error('Only image files can be added.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Image is over 10MB. Choose a smaller photo.');
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = bitmapUrl;
    });
    const scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', 0.82);
    if (url.length > 950000) throw new Error('Photo is still too large after compression for demo storage.');
    return url;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function MediaPicker({ items, onChange, stages, defaultStage, say, label = 'Add photos' }) {
  const [stage, setStage] = useState(defaultStage || stages[0][0]);
  const [busy, setBusy] = useState(false);
  const addFiles = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, Math.max(0, 6 - items.length));
    e.target.value = '';
    if (!files.length) return say('Maximum 6 photos at a time in the demo.');
    setBusy(true);
    try {
      const added = [];
      for (const file of files) {
        added.push({ id: uid('tmp'), url: await processImageFile(file), caption: '', stage });
      }
      onChange([...items, ...added]);
    } catch (err) {
      say(err.message || 'That image could not be added.');
    }
    setBusy(false);
  };
  return (
    <div className="media-picker">
      <div className="media-picker-controls">
        {stages.length > 1 && (
          <label>Media stage
            <select value={stage} onChange={(e) => setStage(e.target.value)}>
              {stages.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
        <label className="btn btn-ghost file-btn">
          {busy ? 'Compressing photos' : label}
          <input type="file" accept="image/*" multiple hidden onChange={addFiles} />
        </label>
      </div>
      <p className="small muted">Photos are resized and compressed. Demo media is stored only in this browser, production uses secure cloud storage. Maximum 6 at a time.</p>
      {items.length > 0 && (
        <div className="media-preview-grid">
          {items.map((item) => (
            <figure key={item.id} className="media-preview">
              <img src={item.url} alt={item.caption || 'Ticket media preview'} />
              <figcaption>
                <span className="status">{stageLabel(item.stage)}</span>
                <input
                  value={item.caption}
                  onChange={(e) => onChange(items.map((x) => (x.id === item.id ? { ...x, caption: e.target.value } : x)))}
                  placeholder="Caption, what does this show?"
                  aria-label="Photo caption"
                />
                <button type="button" className="link-button" onClick={() => onChange(items.filter((x) => x.id !== item.id))}>Remove photo</button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

function MediaGallery({ db, ticket, me, update, say }) {
  const [filter, setFilter] = useState('all');
  const [lightbox, setLightbox] = useState(null);
  const [pending, setPending] = useState([]);
  const media = (db.media || []).filter((m) => m.ticketId === ticket.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const shown = filter === 'all' ? media : media.filter((m) => m.stage === filter);
  const isCreator = me?.id === ticket.creatorId;
  const isExecutor = me?.id === ticket.acceptedExecutorId;
  const canAdd = isCreator || isExecutor;
  const stages = isCreator
    ? MEDIA_STAGES.filter(([id]) => ['brief', 'during', 'dispute'].includes(id))
    : MEDIA_STAGES.filter(([id]) => ['before', 'during', 'delivery', 'dispute'].includes(id));
  const publish = () => {
    if (!pending.length) return say('Add at least one photo first.');
    update((next) => {
      next.media = next.media || [];
      pending.forEach((item) => next.media.push({
        id: uid('md'), ticketId: ticket.id, uploaderId: me.id, stage: item.stage,
        caption: item.caption.trim() || `${stageLabel(item.stage)} photo`,
        url: item.url, locationStamp: ticket.executionLocation, createdAt: new Date().toISOString(),
      }));
      notify(next, isCreator ? ticket.acceptedExecutorId : ticket.creatorId,
        `${me.name} added ${pending.length} media photo${pending.length > 1 ? 's' : ''} to, ${ticket.name}.`, ticket.id);
    });
    setPending([]);
    say('Media added to the ticket evidence record.');
  };
  return (
    <article className="card media-card">
      <div className="section-head">
        <div>
          <p className="eyebrow">Evidence record</p>
          <h2>Ticket media, {media.length}</h2>
        </div>
        <span className="status">Correlated in disputes</span>
      </div>
      <p className="muted small">Creator and performer photos sit on one timestamped record. If there is a clash, MIDUMAN compares brief, before, during and delivery media side by side to settle it.</p>
      <div className="chip-row" aria-label="Filter media by stage">
        <button className={filter === 'all' ? 'chip active' : 'chip'} onClick={() => setFilter('all')}>All stages</button>
        {MEDIA_STAGES.map(([id, name]) => (
          <button key={id} className={filter === id ? 'chip active' : 'chip'} onClick={() => setFilter(id)}>
            {name}, {media.filter((m) => m.stage === id).length}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="empty compact"><strong>No media in this stage yet.</strong><p>Photos added here become part of the dispute evidence pack.</p></div>
      ) : (
        <div className="media-grid">
          {shown.map((m) => (
            <button key={m.id} type="button" className="media-thumb" onClick={() => setLightbox(m)}>
              <img src={m.url} alt={m.caption} loading="lazy" />
              <span className="media-thumb-meta">
                <strong>{stageLabel(m.stage)}</strong>
                <small>{m.caption}</small>
                <small>{userById(db, m.uploaderId)?.name} · {new Date(m.createdAt).toLocaleString('en-NG')}</small>
              </span>
            </button>
          ))}
        </div>
      )}
      {canAdd && (
        <div className="media-add">
          <h3>{isCreator ? 'Add brief or clarification media' : 'Add progress or proof media'}</h3>
          <MediaPicker items={pending} onChange={setPending} stages={stages} say={say} />
          <button className="btn btn-primary" onClick={publish}>Publish media to ticket</button>
        </div>
      )}
      {lightbox && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Ticket media viewer" onClick={() => setLightbox(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.url} alt={lightbox.caption} />
            <figcaption>
              <strong>{stageLabel(lightbox.stage)}. {lightbox.caption}</strong>
              <span>{userById(db, lightbox.uploaderId)?.name} · {new Date(lightbox.createdAt).toLocaleString('en-NG')} · Location stamp, {lightbox.locationStamp || ticket.executionLocation} (demo)</span>
              <button className="btn btn-primary" onClick={() => setLightbox(null)}>Close</button>
            </figcaption>
          </figure>
        </div>
      )}
    </article>
  );
}

function EvidencePack({ db, ticket }) {
  const media = (db.media || []).filter((m) => m.ticketId === ticket.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const creatorMedia = media.filter((m) => m.uploaderId === ticket.creatorId);
  const performerMedia = media.filter((m) => m.uploaderId !== ticket.creatorId);
  const column = (title, list) => (
    <div className="evidence-column">
      <h3>{title}, {list.length}</h3>
      {list.length === 0 && <p className="muted small">No media from this side yet.</p>}
      {list.map((m) => (
        <figure key={m.id} className="evidence-item">
          <img src={m.url} alt={m.caption} loading="lazy" />
          <figcaption>
            <strong>{stageLabel(m.stage)}</strong>
            <span>{m.caption}</span>
            <small>{userById(db, m.uploaderId)?.name} · {new Date(m.createdAt).toLocaleString('en-NG')} · {m.locationStamp || ticket.executionLocation}</small>
          </figcaption>
        </figure>
      ))}
    </div>
  );
  return (
    <div className="evidence-pack">
      <h3>Media evidence pack, creator versus performer</h3>
      <p className="muted small">Compare what was briefed against what was shown before, during and at delivery. Timestamps and location stamps are demo records, production uses verified upload metadata.</p>
      <div className="evidence-grid">
        {column('Creator media', creatorMedia)}
        {column('Performer media', performerMedia)}
      </div>
    </div>
  );
}

function SafetyBand({ go }) {
  const items = [
    ['Escrow first, always', 'Never pay outside MIDUMAN and never start work before escrow shows funded. Off-platform payment loses all protection.'],
    ['Media evidence', 'Creator and performer photos are timestamped on the ticket, so disputes are settled by comparing evidence, not stories.'],
    ['Delivery code plus proof', 'Completion needs the receiver code and proof media for item and inspection tickets.'],
    ['Verified tiers and limits', 'Bank verified and ID verified tiers unlock higher ticket values. New accounts are labelled clearly.'],
    ['Chat safety scanner', 'Phone numbers, account numbers and pay-direct requests in chat are flagged before money moves off platform.'],
    ['Report and block', 'Report a ticket or user, block bad actors, and MIDUMAN admin reviews reports and dispute evidence packs.'],
  ];
  return (
    <section className="section band safety-band">
      <p className="eyebrow">Safety centre</p>
      <h2>How MIDUMAN protects you</h2>
      <p className="muted section-intro">{FEE_TAGLINE} {FEE_COVERS}</p>
      <Carousel label="Safety features, swipe" className="trust-carousel">
        {items.map(([title, text]) => (
          <article className="card trust-card" key={title}>
            <span className="category-icon amber"><Icon name="shield" size={22} /></span>
            <h3>{title}</h3>
            <p className="muted">{text}</p>
          </article>
        ))}
      </Carousel>
      {go && <button className="btn btn-primary" onClick={() => go('safety')}>Open the safety centre</button>}
    </section>
  );
}


function SafetyPage({ go }) {
  return (
    <>
      <section className="section narrow">
        <PageHead eyebrow="Safety centre" title="Stay protected on MIDUMAN"
          sub="Escrow, media evidence, verified tiers and reporting work together. The golden rule, keep agreement, chat and payment inside MIDUMAN." />
        <div className="stack">
          <article className="card">
            <h2>The fee, plainly</h2>
            <p>{FEE_TAGLINE}</p>
            <p className="muted">{FEE_COVERS} On {naira(100000)} agreed, the creator pays {naira(107500)}, the executor receives {naira(92500)}, and MIDUMAN keeps {naira(15000)}.</p>
            <FeeTable price={100000} />
          </article>
          <article className="card">
            <h2>Never do these</h2>
            <ul className="check-list">
              <li>Never transfer to a personal account for a MIDUMAN ticket.</li>
              <li>Never start work before escrow shows funded on the ticket.</li>
              <li>Never carry an unknown sealed package or undeclared item.</li>
              <li>Never share your delivery code before true delivery.</li>
              <li>Never move chat to WhatsApp or Telegram to avoid the fee, protection ends there.</li>
            </ul>
          </article>
          <article className="card">
            <h2>If there is a clash</h2>
            <p className="muted">Open a dispute on the funded ticket. Release freezes. MIDUMAN compares creator brief media against performer before, during and delivery media, chat records, contents declaration and the delivery code record, then releases, refunds or splits.</p>
            <button className="btn btn-primary" onClick={() => go('feed')}>Browse tickets safely</button>
          </article>
        </div>
      </section>
      <SafetyBand />
    </>
  );
}

function Home({ db, go }) {
  const live = db.tickets.filter((t) => ['live', 'in-discussion'].includes(t.status));
  const steps = [
    ['Post a ticket', 'Name the need, write the brief, set the execution location and the amount you are willing to pay.'],
    ['People there respond', 'Users in that location are notified. Interested executors show as a count on your ticket. They cannot message you first.'],
    ['You open the chats', 'Only you, the creator, can open a private chat with each interested person, inside the ticket. Agree the price there.'],
    ['Pay into escrow', 'You pay the agreed price plus just 7 and a half percent. The executor sees proof the money is held before starting work.'],
    ['Confirm and release', 'The executor delivers with proof photos and your delivery code. You confirm, MIDUMAN releases payment minus the executor 7.5 percent.'],
  ];
  const trust = [
    ['No work before escrow', 'The executor sees proof the money is held before starting, so nobody works on a promise.'],
    ['Delivery code plus proof photo', 'Item and inspection tickets close with a code only the receiver holds, correlated with timestamped proof media.'],
    ['Declared contents only', 'Unknown sealed packages are banned. The executor may inspect before accepting custody.'],
    ['Disputes freeze release', 'Either side can open a dispute. Money stays held while MIDUMAN compares creator and performer media side by side.'],
    ['Verified payouts', 'Payment goes only to a bank account whose name matches the verified executor.'],
  ];
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Location based tickets, escrow protected</p>
          <h1>Need something done where you are not?</h1>
          <p className="lead">
            Post a ticket for that location. People there get notified, you chat inside the ticket,
            agree a price, and pay into escrow. The executor sees the money is held before starting.
            You release it only when the work is confirmed done.
          </p>
          <div className="hero-actions cta-pair">
            <button className="btn btn-primary btn-large" onClick={() => go('create')}>Post a ticket</button>
            <button className="btn btn-ghost btn-large" onClick={() => go('feed')}>Browse tickets near you</button>
          </div>
          <div className="hero-trust">
            <span><Icon name="shield" size={17} /> Escrow held in the middle</span>
            <span><Icon name="check" size={17} /> Just 7 and a half percent from each side</span>
            <span><Icon name="pin" size={17} /> People in the exact location</span>
          </div>
          <p className="hero-note">Example: you are in Victoria Island and need a bag brought from FUTA, Akure to Lagos. Someone already travelling that route can carry it, with the money held safely in the middle.</p>
        </div>
        <div className="hero-panel card">
          <p className="eyebrow">Transparent fees</p>
          <h2>How the fee works</h2>
          <p className="muted">{FEE_TAGLINE} {FEE_COVERS}</p>
          <FeeTable price={100000} />
          <p className="small muted">On an agreed price of {naira(100000)}, the creator pays {naira(107500)}, the executor receives {naira(92500)}, MIDUMAN keeps {naira(15000)}.</p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Categories</p>
            <h2>What people post</h2>
          </div>
          <button className="link-button" onClick={() => go('create')}>Post in a category</button>
        </div>
        <Carousel label="Swipe through categories" className="category-carousel">
          {CATEGORIES.map((c) => (
            <article className="card category-card" key={c.id} onClick={() => go('feed', null, { category: c.id })}>
              <span className="category-icon"><Icon name={c.id === 'travel-carry' ? 'pin' : c.id === 'documents' ? 'ticket' : 'shield'} size={22} /></span>
              <h3>{c.name}</h3>
              <p className="muted">{c.blurb}</p>
              <span className="card-link">See tickets</span>
            </article>
          ))}
        </Carousel>
      </section>

      <section className="section band">
        <p className="eyebrow">The flow</p>
        <h2>How it works</h2>
        <Carousel label="Five steps, swipe" className="steps-carousel">
          {steps.map(([title, text], i) => (
            <article className="card step" key={title}>
              <span className="step-number">{i + 1}</span>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </article>
          ))}
        </Carousel>
      </section>


      <section className="section band construction-band">
        <p className="eyebrow">Real estate and construction</p>
        <h2>Building from abroad? Verify before you pay.</h2>
        <p className="muted section-intro">
          You are in London, your project is in Ikoyi and your contractor is on finishes.
          Post a ticket and an independent third party on ground checks the work, sends photo
          and video proof and a snag list, and your money stays in escrow until the report lands.
          Inspectors must declare any relationship with the contractor. Contractor staff cannot
          inspect their own project.
        </p>
        <div className="action-row cta-pair">
          <button className="btn btn-primary" onClick={() => go('ticket', 't-ikoyi-third-party')}>See the Ikoyi example ticket</button>
          <button className="btn btn-ghost" onClick={() => go('feed', null, { category: 'property-inspection' })}>Browse property inspection tickets</button>
        </div>
        <Carousel label="Construction ticket templates, swipe" className="template-carousel">
          {CONSTRUCTION_TEMPLATES.map((t) => (
            <article className="card template-card" key={t.id}>
              <span className="category-label">{categoryName(t.category)}</span>
              <h3>{t.name}</h3>
              <p className="muted">{t.summary}</p>
              <p className="template-budget">Typical budget {naira(t.budgetMin)} to {naira(t.budgetMax)}</p>
              <button className="btn btn-primary btn-small" onClick={() => go('create', null, { templateId: t.id })}>Use this template</button>
            </article>
          ))}
        </Carousel>
        <p className="small muted">Inspection is a visual report only. MIDUMAN does not verify land title or certify structures. Title checks need your lawyer, structural sign-off needs a licensed engineer.</p>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Live now</p>
            <h2>Live tickets</h2>
          </div>
          <button className="link-button" onClick={() => go('feed')}>See all tickets</button>
        </div>
        {live.length === 0 ? (
          <div className="card empty">No live tickets right now. Post the first one.</div>
        ) : (
          <Carousel label="Swipe through live tickets" className="tickets-carousel">
            {live.map((t) => <TicketCard key={t.id} db={db} ticket={t} onOpen={(id) => go('ticket', id)} />)}
          </Carousel>
        )}
      </section>

      <SafetyBand go={go} />
      <section className="section band">
        <p className="eyebrow">Trust</p>
        <h2>Why escrow matters</h2>
        <p className="muted section-intro">
          The person paying fears losing money to a stranger. The person doing the work fears not being paid.
          MIDUMAN holds the money in the middle through a licensed payment partner, so neither side has to trust
          the other with cash up front. Deals agreed outside the app are not protected.
        </p>
        <Carousel label="Trust rules, swipe" className="trust-carousel">
          {trust.map(([title, text]) => (
            <article className="card trust-card" key={title}>
              <span className="category-icon amber"><Icon name="shield" size={22} /></span>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </article>
          ))}
        </Carousel>
      </section>
    </>
  );
}

function Feed({ db, go, me, initialCategory = 'all' }) {
  const [location, setLocation] = useState('all');
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const tickets = useMemo(
    () =>
      db.tickets.filter((t) => {
        if (location !== 'all' && t.executionLocation !== location) return false;
        if (category !== 'all' && t.category !== category) return false;
        if (onlyMine && me && t.creatorId !== me.id) return false;
        if (me && isBlocked(db, me.id, t.creatorId)) return false;
        if (query && !`${t.name} ${t.brief} ${t.executionLocation}`.toLowerCase().includes(query.toLowerCase())) return false;
        return true;
      }),
    [db, location, category, query, onlyMine, me],
  );
  return (
    <section className="section">
      <PageHead eyebrow="Marketplace" title="Tickets"
        sub="Filter by where the work happens. Express interest, and the creator decides who to chat with."
        action={<button className="btn btn-primary" onClick={() => go('create')}>Post a ticket</button>} />
      <div className="chip-row" role="tablist" aria-label="Categories">
        <button className={category === 'all' ? 'chip active' : 'chip'} onClick={() => setCategory('all')}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={category === c.id ? 'chip active' : 'chip'} onClick={() => setCategory(c.id)}>{c.name}</button>
        ))}
      </div>
      <div className="filters card">
        <label>Execution location
          <select value={location} onChange={(e) => setLocation(e.target.value)}>
            <option value="all">All locations</option>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label>Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Search
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Bag, inspection, Abuja" />
        </label>
        {me && (
          <label className="check-label">
            <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
            Only tickets I created
          </label>
        )}
      </div>
      <p className="muted small result-count">{tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'} found</p>
      {tickets.length === 0 ? (
        <div className="card empty">
          <strong>No tickets match.</strong>
          <p>Try another location, or post the first ticket there.</p>
          <button className="btn btn-primary" onClick={() => go('create')}>Post a ticket</button>
        </div>
      ) : (
        <div className="ticket-grid">
          {tickets.map((t) => <TicketCard key={t.id} db={db} ticket={t} onOpen={(id) => go('ticket', id)} />)}
        </div>
      )}
    </section>
  );
}

function Auth({ db, update, setCurrentUserId, go, say }) {
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ name: '', email: '', phone: '', homeLocation: LOCATIONS[0] });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const signUp = (e) => {
    e.preventDefault();
    if (db.users.some((u) => u.email.toLowerCase() === form.email.toLowerCase())) {
      say('That email already has a demo account. Sign in instead.');
      return;
    }
    const id = uid('u');
    update((next) => {
      next.users.push({
        id,
        name: form.name,
        email: form.email,
        phone: form.phone,
        homeLocation: form.homeLocation,
        locationsServed: [form.homeLocation],
        categoriesFollowed: [],
        tier: 0,
        rating: 5.0,
        completed: 0,
        joined: String(new Date().getFullYear()),
        bank: null,
        role: 'member',
      });
    });
    setCurrentUserId(id);
    say('Demo account created. Add payout bank details in your profile to reach Tier 1.');
    go('profile');
  };

  return (
    <section className="section narrow">
      <PageHead eyebrow="Account" title={mode === 'signin' ? 'Welcome back' : 'Create your account'}
        sub="Demo auth only. No password is stored or checked in this prototype." />
      <div className="tabs auth-tabs">
        <button className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>Sign in</button>
        <button className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Sign up</button>
      </div>
      {mode === 'signin' ? (
        <div className="card stack">
          <p className="muted">Pick a demo account. Ayotunde is the creator of the FUTA bag ticket. Tobi is an executor in Akure. MIDUMAN Admin can resolve disputes.</p>
          {db.users.map((u) => (
            <button
              key={u.id}
              className="account-row"
              onClick={() => { setCurrentUserId(u.id); say(`Signed in as ${u.name}.`); go('feed'); }}
            >
              <Avatar user={u} />
              <span><strong>{u.name}</strong><small>{u.email} · {u.homeLocation} · {tierLabel(u.tier)}</small></span>
            </button>
          ))}
        </div>
      ) : (
        <form className="card stack" onSubmit={signUp}>
          <label>Full name<input required value={form.name} onChange={set('name')} placeholder="Your legal name, it must match your bank account" /></label>
          <label>Email<input required type="email" value={form.email} onChange={set('email')} /></label>
          <label>Phone<input required value={form.phone} onChange={set('phone')} placeholder="0803 000 0000" /></label>
          <label>Home location
            <select value={form.homeLocation} onChange={set('homeLocation')}>
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <button className="btn btn-primary btn-large btn-submit">Create demo account</button>
        </form>
      )}
    </section>
  );
}

function CreateTicket({ db, me, update, go, say, initialTemplateId = '' }) {
  const initialTemplate = templateById(initialTemplateId);
  const [templateId, setTemplateId] = useState(initialTemplateId);
  const [form, setForm] = useState({
    name: initialTemplate ? initialTemplate.title : '',
    brief: initialTemplate ? initialTemplate.brief : '',
    category: initialTemplate ? initialTemplate.category : 'travel-carry',
    executionLocation: initialTemplate ? 'Ikoyi, Lagos' : 'FUTA, Akure',
    destination: '',
    offerAmount: initialTemplate ? String(initialTemplate.budgetMin) : '',
    deadline: '',
    contentsDeclaration: '',
  });
  const [media, setMedia] = useState([]);
  const activeTemplate = templateById(templateId);
  const applyTemplate = (id) => {
    setTemplateId(id);
    const t = templateById(id);
    if (t) {
      setForm((f) => ({
        ...f,
        name: t.title,
        brief: t.brief,
        category: t.category,
        offerAmount: String(t.budgetMin),
      }));
    }
  };
  if (!me) return null;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const needsContents = categoryIsItem(form.category);
  const offer = Number(form.offerAmount) || 0;
  const overTierLimit = offer > tierLimit(me);
  const lowPrice = offer > 0 && offer < (CATEGORY_TYPICAL_MIN[form.category] || 10000) * 0.4;
  const duplicate = db.tickets.find((t) => t.creatorId === me.id && ['live', 'in-discussion'].includes(t.status)
    && t.executionLocation === form.executionLocation
    && form.name.trim().length > 8
    && t.name.toLowerCase().includes(form.name.trim().toLowerCase().slice(0, 18)));

  const submit = (e) => {
    e.preventDefault();
    if (overTierLimit) return say(`That amount is above your Tier ${me.tier} limit of ${naira(tierLimit(me))}. Verify more on your account page or lower the amount.`);
    if (needsContents && media.length === 0) return say('Item and dispatch tickets need at least one photo of the item with the contents declaration. Add a brief photo below.');
    const id = uid('t');
    update((next) => {
      next.tickets.unshift({
        id,
        creatorId: me.id,
        name: form.name.trim(),
        brief: form.brief.trim(),
        category: form.category,
        executionLocation: form.executionLocation,
        destination: form.destination,
        offerAmount: Number(form.offerAmount),
        deadline: form.deadline,
        contentsDeclaration: form.contentsDeclaration.trim(),
        templateId: templateId || null,
        deliverables: activeTemplate ? activeTemplate.deliverables : [],
        status: 'live',
        acceptedExecutorId: null,
        agreedPrice: null,
        deliveryCode: String(Math.floor(1000 + Math.random() * 9000)),
        createdAt: new Date().toISOString(),
      });
      next.media = next.media || [];
      media.forEach((item) => next.media.push({
        id: uid('md'), ticketId: id, uploaderId: me.id, stage: 'brief',
        caption: item.caption.trim() || 'Creator brief photo', url: item.url,
        locationStamp: form.executionLocation, createdAt: new Date().toISOString(),
      }));
      next.users
        .filter((u) => u.id !== me.id && u.locationsServed.includes(form.executionLocation))
        .forEach((u) => notify(next, u.id, `New ${categoryName(form.category)} ticket near ${form.executionLocation}. ${form.name}`, id));
    });
    say('Ticket is live. People in that location have been notified in the demo.');
    go('ticket', id);
  };

  return (
    <section className="section narrow">
      <PageHead eyebrow="New ticket" title="Post a ticket"
        sub="Be honest and complete in the brief. Hidden work is grounds for dispute. Unknown sealed packages, cash, cards and illegal items are banned." />
      <form className="card stack form-card" onSubmit={submit}>
        <h2 className="form-step"><span>1</span> Start from a template, optional</h2>
        <label>Real estate and construction templates
          <select value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
            <option value="">No template, write my own ticket</option>
            {CONSTRUCTION_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>{t.name}, typical {naira(t.budgetMin)} to {naira(t.budgetMax)}</option>
            ))}
          </select>
        </label>
        {activeTemplate && (
          <div className="template-preview">
            <p className="muted">{activeTemplate.summary} Edit the title, brief, location and amount below to fit your project.</p>
            <h3>Deliverables checklist</h3>
            <ul className="deliverables-list">
              {activeTemplate.deliverables.map((d) => <li key={d}><Icon name="check" size={15} /> {d}</li>)}
            </ul>
            <div className="notice"><strong>Safety and rules.</strong> {activeTemplate.safety}</div>
          </div>
        )}
        <h2 className="form-step"><span>2</span> What do you need?</h2>
        <label>Ticket name
          <input required value={form.name} onChange={set('name')} placeholder="Bring a bag of clothes from FUTA, Akure to Lagos" />
        </label>
        <label>Brief
          <textarea required rows="5" value={form.brief} onChange={set('brief')} placeholder="What exactly is needed, where pickup and delivery happen, and what success looks like." />
        </label>
        <h3>Ticket photos, creator brief media</h3>
        <p className="muted small">Show the item, site, property or document clearly. Performer media will be compared against these photos if there is a dispute. Item and dispatch tickets must include at least one photo.</p>
        <MediaPicker items={media} onChange={setMedia} stages={[['brief', 'Creator brief']]} say={say} label="Add ticket photos" />
        <h2 className="form-step"><span>3</span> Where and when?</h2>
        <div className="form-grid">
          <label>Category
            <select value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Amount you are willing to pay, naira
            <input required type="number" min="1000" step="500" value={form.offerAmount} onChange={set('offerAmount')} placeholder="15000" />
          </label>
          <label>Execution location
            <select value={form.executionLocation} onChange={set('executionLocation')}>
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>Destination, if relevant
            <select value={form.destination} onChange={set('destination')}>
              <option value="">No destination</option>
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>Deadline
            <input required type="date" value={form.deadline} onChange={set('deadline')} />
          </label>
        </div>
        <h2 className="form-step"><span>4</span> Safety and price check</h2>
        {needsContents && (
          <label>Contents declaration, required for item tickets
            <textarea
              required
              rows="3"
              value={form.contentsDeclaration}
              onChange={set('contentsDeclaration')}
              placeholder="Exactly what is inside. The executor may inspect before accepting custody. Unknown sealed packages, cash, cards and illegal items are banned."
            />
          </label>
        )}
        {overTierLimit && (
          <div className="notice danger"><strong>Above your verification limit.</strong> Tier {me.tier} tickets are capped at {naira(tierLimit(me))} in the demo. Verify your bank or ID on the account page to unlock higher values.</div>
        )}
        {lowPrice && (
          <div className="notice"><strong>Price looks far below the usual range</strong> for {categoryName(form.category)}. Very low offers attract scams and no-shows. Check the amount is genuine.</div>
        )}
        {duplicate && (
          <div className="notice"><strong>Possible duplicate.</strong> You already have a similar live ticket in {form.executionLocation}, {duplicate.name}. Duplicate tickets can be reported as spam.</div>
        )}
        <div className="notice strong"><strong>Escrow first.</strong> {FEE_TAGLINE} Never pay the executor directly, off-platform payment loses escrow protection.</div>
        {isConstructionCategory(form.category) && (
          <div className="notice">
            <strong>Conflict of interest rule.</strong> Inspectors must declare any relationship
            with your contractor before expressing interest. Contractor staff cannot inspect
            their own project. Arrange site access permission with the contractor before the visit.
          </div>
        )}
        {form.offerAmount > 0 && (
          <div>
            <h3>Fee preview at your offer</h3>
            <FeeTable price={Number(form.offerAmount)} />
          </div>
        )}
        <button className="btn btn-primary btn-large btn-submit">Publish ticket</button>
      </form>
    </section>
  );
}

function TicketDetail({ db, me, ticketId, update, go, say, setCurrentUserId }) {
  const ticket = db.tickets.find((t) => t.id === ticketId);
  const [activeChatId, setActiveChatId] = useState(null);
  const [draft, setDraft] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [conflictDeclared, setConflictDeclared] = useState(false);
  const [proofMedia, setProofMedia] = useState([]);
  const [reportReason, setReportReason] = useState('');

  if (!ticket) {
    return (
      <section className="section narrow">
        <h1>Ticket not found</h1>
        <button className="btn btn-primary" onClick={() => go('feed')}>Back to tickets</button>
      </section>
    );
  }

  const creator = userById(db, ticket.creatorId);
  const interests = db.interests.filter((i) => i.ticketId === ticket.id);
  const chats = db.chats.filter((c) => c.ticketId === ticket.id);
  const escrow = db.escrows.find((e) => e.ticketId === ticket.id);
  const dispute = db.disputes.find((d) => d.ticketId === ticket.id && d.status === 'open');
  const isCreator = me?.id === ticket.creatorId;
  const isAcceptedExecutor = me?.id === ticket.acceptedExecutorId;
  const myInterest = me && interests.some((i) => i.executorId === me.id);
  const myChat = me && chats.find((c) => c.executorId === me.id);
  const visibleChats = isCreator ? chats : myChat ? [myChat] : [];
  const activeChat = visibleChats.find((c) => c.id === activeChatId) || visibleChats[0] || null;
  const messages = activeChat ? db.messages.filter((m) => m.chatId === activeChat.id) : [];
  const funded = Boolean(escrow && ['funded', 'frozen'].includes(escrow.status));
  const otherPartyId = isCreator ? ticket.acceptedExecutorId : ticket.creatorId;
  const myRating = me && db.ratings.find((r) => r.ticketId === ticket.id && r.raterId === me.id);

  const systemMessage = (next, chatId, text) => {
    next.messages.push({ id: uid('m'), chatId, senderId: 'system', text, createdAt: new Date().toISOString() });
  };

  const isConstruction = isConstructionCategory(ticket.category);
  const expressInterest = () => {
    if (!me) return go('auth');
    if (isBlocked(db, me.id, ticket.creatorId) || isBlocked(db, ticket.creatorId, me.id)) return say('You cannot interact with this account. A block is in place.');
    if ((ticket.agreedPrice || ticket.offerAmount) > tierLimit(me)) return say(`This ticket is above your Tier ${me.tier} limit of ${naira(tierLimit(me))}. Verify bank or ID on your account page first.`);
    if (isConstruction && !conflictDeclared) {
      return say('Declare first that you have no undisclosed relationship with the contractor on this project.');
    }
    update((next) => {
      next.interests.push({ id: uid('i'), ticketId: ticket.id, executorId: me.id, conflictDeclaration: isConstruction ? true : undefined, createdAt: new Date().toISOString() });
      notify(next, ticket.creatorId, `${me.name} is interested in your ticket, ${ticket.name}. Only you can open the chat.`, ticket.id);
    });
    say('Interest sent. The creator decides whether to open a chat with you. You cannot message first.');
  };

  const openChat = (executorId) => {
    const existing = chats.find((c) => c.executorId === executorId);
    if (existing) return setActiveChatId(existing.id);
    const chatId = uid('c');
    update((next) => {
      next.chats.push({ id: chatId, ticketId: ticket.id, creatorId: me.id, executorId, status: 'open' });
      const t = next.tickets.find((x) => x.id === ticket.id);
      if (t.status === 'live') t.status = 'in-discussion';
      systemMessage(next, chatId, 'Chat opened by the ticket creator. Agree the price here, then the creator funds escrow before any work starts. Deals outside MIDUMAN are not protected.');
      notify(next, executorId, `The creator opened a chat with you on, ${ticket.name}.`, ticket.id);
    });
    setActiveChatId(chatId);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeChat) return;
    if (isBlocked(db, me.id, isCreator ? activeChat.executorId : ticket.creatorId)) return say('You blocked this user. Unblock from your account page to chat again.');
    const flags = scanMessage(draft);
    const otherId = isCreator ? activeChat.executorId : ticket.creatorId;
    update((next) => {
      next.messages.push({ id: uid('m'), chatId: activeChat.id, senderId: me.id, text: draft.trim(), safetyFlags: flags, createdAt: new Date().toISOString() });
      notify(next, otherId, `New message on, ${ticket.name}.`, ticket.id);
    });
    if (flags.length) say('Safety warning. That message was flagged. Keep payment inside MIDUMAN escrow or protection is lost.');
    setDraft('');
  };

  const attachChatImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeChat) return;
    try {
      const url = await processImageFile(file);
      const otherId = isCreator ? activeChat.executorId : ticket.creatorId;
      update((next) => {
        next.media = next.media || [];
        next.media.push({ id: uid('md'), ticketId: ticket.id, uploaderId: me.id, stage: 'during', caption: 'Photo shared in ticket chat', url, locationStamp: ticket.executionLocation, createdAt: new Date().toISOString() });
        next.messages.push({ id: uid('m'), chatId: activeChat.id, senderId: me.id, text: 'Shared a photo, added to ticket media evidence.', mediaUrl: url, createdAt: new Date().toISOString() });
        notify(next, otherId, `${me.name} shared a photo on, ${ticket.name}.`, ticket.id);
      });
      say('Photo shared and added to the ticket media record.');
    } catch (err) {
      say(err.message || 'That image could not be attached.');
    }
  };

  const proposePrice = () => {
    const amount = Number(priceInput);
    if (!amount || amount < 1000) return say('Enter a price of at least 1,000 naira.');
    const otherId = isCreator ? activeChat.executorId : ticket.creatorId;
    update((next) => {
      next.messages.push({
        id: uid('m'),
        chatId: activeChat.id,
        senderId: me.id,
        text: `Price proposal, ${naira(amount)}`,
        proposalAmount: amount,
        proposalStatus: 'pending',
        createdAt: new Date().toISOString(),
      });
      notify(next, otherId, `${me.name} proposed ${naira(amount)} on, ${ticket.name}.`, ticket.id);
    });
    setPriceInput('');
  };

  const acceptPrice = (message) => {
    const executor = userById(db, activeChat.executorId);
    if (message.proposalAmount > tierLimit(creator) || message.proposalAmount > tierLimit(executor)) {
      return say(`That price is above a verification tier limit. Creator limit ${naira(tierLimit(creator))}, executor limit ${naira(tierLimit(executor))}. Verify more before agreeing.`);
    }
    update((next) => {
      const t = next.tickets.find((x) => x.id === ticket.id);
      t.agreedPrice = message.proposalAmount;
      t.acceptedExecutorId = activeChat.executorId;
      t.status = 'price-agreed';
      next.messages.forEach((m) => {
        if (m.id === message.id) m.proposalStatus = 'accepted';
        else if (m.proposalStatus === 'pending') m.proposalStatus = 'closed';
      });
      next.chats.forEach((c) => {
        if (c.ticketId === ticket.id && c.id !== activeChat.id) {
          c.status = 'closed';
          systemMessage(next, c.id, 'The creator agreed a price with another executor. This chat is closed. Thank you for your interest.');
          notify(next, c.executorId, `Another executor was chosen for, ${ticket.name}.`, ticket.id);
        }
      });
      systemMessage(next, activeChat.id, `Price agreed at ${naira(message.proposalAmount)}. Creator, fund escrow next. Executor, do not start work until escrow shows funded.`);
      notify(next, ticket.creatorId, `Price agreed at ${naira(message.proposalAmount)}. Fund escrow to lock it in.`, ticket.id);
      notify(next, activeChat.executorId, `Price agreed at ${naira(message.proposalAmount)}. Wait for escrow funding before starting.`, ticket.id);
    });
    say('Price agreed. The creator now funds escrow.');
  };

  const fundEscrow = async () => {
    setBusy(true);
    const record = await payments.fundEscrow(ticket, feeBreakdown(ticket.agreedPrice));
    update((next) => {
      next.escrows.push(record);
      const t = next.tickets.find((x) => x.id === ticket.id);
      t.status = 'escrow-funded';
      const chat = next.chats.find((c) => c.ticketId === ticket.id && c.executorId === t.acceptedExecutorId);
      if (chat) systemMessage(next, chat.id, `Escrow funded. ${naira(record.creatorPays)} is held in demo escrow, reference ${record.id}. Executor may start work now.`);
      notify(next, t.acceptedExecutorId, `Escrow funded for, ${ticket.name}. You can start work.`, ticket.id);
    });
    setBusy(false);
    say('Demo escrow funded. The executor can see proof before starting.');
  };

  const startWork = () => {
    update((next) => {
      next.tickets.find((x) => x.id === ticket.id).status = 'in-progress';
      notify(next, ticket.creatorId, `Work started on, ${ticket.name}.`, ticket.id);
    });
  };

  const markDelivered = (e) => {
    e.preventDefault();
    if (codeInput.trim() !== ticket.deliveryCode) {
      return say('Delivery code does not match. Ask the receiver for the code shown to the creator.');
    }
    const needsProofPhoto = categoryIsItem(ticket.category) || ['inspection', 'property-inspection', 'construction-supervision', 'materials-verification'].includes(ticket.category);
    const existingProof = (db.media || []).some((m) => m.ticketId === ticket.id && m.uploaderId === me.id && m.stage === 'delivery');
    if (needsProofPhoto && !existingProof && proofMedia.length === 0) {
      return say('Add a delivery proof photo first. Item and inspection tickets need proof media correlated with the delivery code.');
    }
    update((next) => {
      const t = next.tickets.find((x) => x.id === ticket.id);
      t.status = 'delivered';
      t.proofNote = proofNote.trim();
      t.deliveredAt = new Date().toISOString();
      next.media = next.media || [];
      proofMedia.forEach((item) => next.media.push({
        id: uid('md'), ticketId: ticket.id, uploaderId: me.id, stage: 'delivery',
        caption: item.caption.trim() || 'Delivery proof photo', url: item.url,
        locationStamp: ticket.destination || ticket.executionLocation, createdAt: new Date().toISOString(),
      }));
      const chat = next.chats.find((c) => c.ticketId === ticket.id && c.executorId === t.acceptedExecutorId);
      if (chat) systemMessage(next, chat.id, `Marked delivered with the correct delivery code. Proof note, ${proofNote.trim() || 'none given'}. Creator, confirm or dispute.`);
      notify(next, ticket.creatorId, `Delivered, ${ticket.name}. Confirm success to release payment, or open a dispute.`, ticket.id);
    });
    say('Delivered. The creator now confirms or disputes.');
  };

  const confirmAndRelease = async () => {
    setBusy(true);
    const payout = await payments.releaseEscrow(escrow);
    update((next) => {
      const e2 = next.escrows.find((x) => x.id === escrow.id);
      e2.status = 'released';
      e2.releasedAt = new Date().toISOString();
      next.payouts.unshift({ ...payout, kind: 'payout', userId: ticket.acceptedExecutorId, ticketName: ticket.name });
      const t = next.tickets.find((x) => x.id === ticket.id);
      t.status = 'completed';
      const executor = next.users.find((u) => u.id === t.acceptedExecutorId);
      if (executor) executor.completed += 1;
      const chat = next.chats.find((c) => c.ticketId === ticket.id && c.executorId === t.acceptedExecutorId);
      if (chat) systemMessage(next, chat.id, `Creator confirmed success. ${naira(payout.amount)} released to the executor in demo payout, reference ${payout.id}. Please rate each other.`);
      notify(next, t.acceptedExecutorId, `Payment released, ${naira(payout.amount)} for, ${ticket.name}.`, ticket.id);
    });
    setBusy(false);
    say('Payment released in demo. Both sides can now rate each other.');
  };

  const openDispute = (e) => {
    e.preventDefault();
    update((next) => {
      next.disputes.unshift({
        id: uid('d'),
        ticketId: ticket.id,
        openedBy: me.id,
        reason: disputeReason.trim(),
        status: 'open',
        createdAt: new Date().toISOString(),
      });
      next.tickets.find((x) => x.id === ticket.id).status = 'disputed';
      const e2 = next.escrows.find((x) => x.ticketId === ticket.id);
      if (e2) e2.status = 'frozen';
      notify(next, otherPartyId, `A dispute was opened on, ${ticket.name}. Escrow release is frozen.`, ticket.id);
      notify(next, 'u-admin', `Dispute opened on, ${ticket.name}.`, ticket.id);
    });
    setDisputeReason('');
    say('Dispute opened. Escrow is frozen until MIDUMAN Admin decides.');
  };

  const submitRating = (e) => {
    e.preventDefault();
    update((next) => {
      next.ratings.push({
        id: uid('r'),
        ticketId: ticket.id,
        raterId: me.id,
        ratedId: otherPartyId,
        score: Number(rating),
        review: review.trim(),
        createdAt: new Date().toISOString(),
      });
      const rated = next.users.find((u) => u.id === otherPartyId);
      const scores = next.ratings.filter((r) => r.ratedId === otherPartyId).map((r) => r.score);
      if (rated && scores.length) {
        rated.rating = Math.round(((rated.rating * 4 + scores.reduce((a, b) => a + b, 0)) / (4 + scores.length)) * 10) / 10;
      }
      notify(next, otherPartyId, `${me.name} rated you ${rating} stars on, ${ticket.name}.`, ticket.id);
    });
    say('Rating submitted.');
  };

  const reportTicket = () => {
    if (!me) return go('auth');
    update((next) => {
      next.reports = next.reports || [];
      next.reports.unshift({ id: uid('rep'), kind: 'ticket', ticketId: ticket.id, reportedUserId: ticket.creatorId, reporterId: me.id, reason: reportReason.trim() || 'Reported from ticket page for MIDUMAN review.', status: 'open', createdAt: new Date().toISOString() });
      notify(next, 'u-admin', `Report filed on ticket, ${ticket.name}.`, ticket.id);
    });
    setReportReason('');
    say('Report sent to MIDUMAN admin. Escrow rules still protect funded tickets.');
  };
  const reportUser = (userId) => {
    if (!me || !userId) return;
    update((next) => {
      next.reports = next.reports || [];
      next.reports.unshift({ id: uid('rep'), kind: 'user', ticketId: ticket.id, reportedUserId: userId, reporterId: me.id, reason: reportReason.trim() || 'Reported from ticket page for MIDUMAN review.', status: 'open', createdAt: new Date().toISOString() });
      notify(next, 'u-admin', `User report filed on, ${ticket.name}.`, ticket.id);
    });
    setReportReason('');
    say('User report sent to MIDUMAN admin.');
  };
  const blockUser = (userId) => {
    if (!me || !userId) return;
    update((next) => {
      next.blocks = next.blocks || [];
      if (!next.blocks.some((b) => b.blockerId === me.id && b.blockedId === userId)) {
        next.blocks.push({ id: uid('blk'), blockerId: me.id, blockedId: userId, createdAt: new Date().toISOString() });
      }
    });
    say('User blocked. Their tickets are hidden from your feed and they cannot start new work with you in the demo.');
  };

  const cancelTicket = () => {
    update((next) => {
      next.tickets.find((x) => x.id === ticket.id).status = 'cancelled';
      interests.forEach((i) => notify(next, i.executorId, `Ticket cancelled, ${ticket.name}.`, ticket.id));
    });
    say('Ticket cancelled.');
  };

  return (
    <section className="section">
      <button className="link-button back-link" onClick={() => go('feed')}><Icon name="chevL" size={16} /> Back to tickets</button>
      <ol className="progress-steps" aria-label="Ticket progress">
        {['Live', 'Chat and agree', 'Escrow funded', 'Delivered', 'Completed'].map((label, i) => {
          const stage = { live: 0, 'in-discussion': 1, 'price-agreed': 1, 'escrow-funded': 2, 'in-progress': 2, delivered: 3, completed: 4, disputed: 3 }[ticket.status] ?? 0;
          return (
            <li key={label} className={i < stage ? 'done' : i === stage ? 'current' : ''}>
              <span>{i < stage ? <Icon name="check" size={14} /> : i + 1}</span>{label}
            </li>
          );
        })}
      </ol>
      <div className="detail-grid">
        <div className="stack">
          <article className="card">
            <div className="ticket-card-top">
              <span className="category-label">{categoryName(ticket.category)}</span>
              <StatusTag status={ticket.status} />
            </div>
            <h1>{ticket.name}</h1>
            <p>{ticket.brief}</p>
            {ticket.contentsDeclaration && (
              <div className="notice"><strong>Contents declaration.</strong> {ticket.contentsDeclaration}</div>
            )}
            {ticket.contractorName && (
              <div className="notice"><strong>Contractor on this project.</strong> {ticket.contractorName}. The inspector must be independent of this contractor.</div>
            )}
            {ticket.deliverables?.length > 0 && (
              <div className="deliverables-box">
                <h3>Deliverables checklist</h3>
                <ul className="deliverables-list">
                  {ticket.deliverables.map((d) => <li key={d}><Icon name="check" size={15} /> {d}</li>)}
                </ul>
                <p className="small muted">The report is visual only. No land title verification and no structural certification on MIDUMAN.</p>
              </div>
            )}
            {isConstruction && (
              <div className="notice">
                <strong>Conflict of interest.</strong> Anyone expressing interest must declare any
                relationship with the contractor. Contractor staff cannot inspect their own project.
                Site access permission from the owner and contractor is required before any visit.
              </div>
            )}
            <dl className="detail-list">
              <div><dt>Execution location</dt><dd>{ticket.executionLocation}</dd></div>
              {ticket.destination && <div><dt>Destination</dt><dd>{ticket.destination}</dd></div>}
              <div><dt>Deadline</dt><dd>{ticket.deadline}</dd></div>
              <div><dt>Creator offer</dt><dd>{naira(ticket.offerAmount)}</dd></div>
              {ticket.agreedPrice && <div><dt>Agreed price</dt><dd>{naira(ticket.agreedPrice)}</dd></div>}
              <div><dt>Interested</dt><dd>{interests.length} {interests.length === 1 ? 'person' : 'people'}</dd></div>
              <div>
                <dt>Creator</dt>
                <dd className="person"><Avatar user={creator} size={28} /> {creator?.name} · <Icon name="star" size={13} /> {creator?.rating} · {tierLabel(creator?.tier)} · {accountAgeLabel(creator)}{isNewAccount(creator) ? ' · New account, take care' : ''} · Trust {trustBreakdown(db, creator).score}/100</dd>
              </div>
              {ticket.acceptedExecutorId && (
                <div>
                  <dt>Accepted executor</dt>
                  <dd className="person">
                    <Avatar user={userById(db, ticket.acceptedExecutorId)} size={28} />
                    {userById(db, ticket.acceptedExecutorId)?.name} · ★ {userById(db, ticket.acceptedExecutorId)?.rating} · Tier {userById(db, ticket.acceptedExecutorId)?.tier} · Trust {trustBreakdown(db, userById(db, ticket.acceptedExecutorId)).score}/100
                  </dd>
                </div>
              )}
            </dl>
            {isCreator && funded && (
              <div className="notice strong">
                Your delivery code is <strong>{ticket.deliveryCode}</strong>. Give it to the receiver, or to the executor only when delivery is truly done.
              </div>
            )}
            {ticket.proofNote && (
              <div className="notice"><strong>Delivery proof note.</strong> {ticket.proofNote}</div>
            )}
            {dispute && (
              <div className="notice danger">
                <strong>Dispute open.</strong> {dispute.reason} Escrow release is frozen. Switch to MIDUMAN Admin in the header to resolve it in the demo.
              </div>
            )}
            <div className="notice strong">
              <strong>Escrow first.</strong> {funded
                ? 'Escrow is funded and held in the middle. Keep all payment inside MIDUMAN.'
                : 'Do not start work and do not pay anyone directly before escrow shows funded on this ticket. Off-platform payment loses all protection.'}
              {' '}{FEE_TAGLINE}
            </div>
            {(ticket.agreedPrice || ticket.offerAmount) > tierLimit(creator) && (
              <div className="notice danger"><strong>Above creator tier limit.</strong> This amount exceeds the creator Tier {creator?.tier} limit of {naira(tierLimit(creator))}. Extra verification is required before escrow.</div>
            )}
            <div className="action-row">
              {!isCreator && ticket.status === 'live' && !myInterest && (
                <div className="stack interest-box">
                  {isConstruction && (
                    <label className="check-label conflict-check">
                      <input type="checkbox" checked={conflictDeclared} onChange={(e) => setConflictDeclared(e.target.checked)} />
                      I declare I have no undisclosed relationship with the contractor on this project, and I am not staff of that contractor.
                    </label>
                  )}
                  <button className="btn btn-primary btn-attend" disabled={isConstruction && !conflictDeclared} onClick={expressInterest}>I can attend to this</button>
                </div>
              )}
              {!isCreator && myInterest && !myChat && (
                <span className="notice inline">Interest sent. Only the creator can open a chat, so wait to be chosen.</span>
              )}
              {isCreator && ['live', 'in-discussion'].includes(ticket.status) && (
                <button className="btn btn-ghost" onClick={cancelTicket}>Cancel ticket</button>
              )}
            </div>
          </article>

          <MediaGallery db={db} ticket={ticket} me={me} update={update} say={say} />

          {isCreator && (
            <article className="card">
              <h2>Interested executors, {interests.length}</h2>
              <p className="muted">Only you can open chats. Executors cannot message you first and cannot see each other.</p>
              {interests.length === 0 && <p className="muted">Nobody yet. The ticket is live in {ticket.executionLocation}.</p>}
              <div className="stack">
                {interests.map((interest) => {
                  const executor = userById(db, interest.executorId);
                  const chat = chats.find((c) => c.executorId === interest.executorId);
                  return (
                    <div className="account-row static" key={interest.id}>
                      <Avatar user={executor} />
                      <span>
                        <strong>{executor?.name}</strong>
                        <small>{executor?.homeLocation} · ★ {executor?.rating} · {executor?.completed} completed · {tierLabel(executor?.tier)} · {accountAgeLabel(executor)}{isNewAccount(executor) ? ' · New account, take care' : ''} · Trust {trustBreakdown(db, executor).score}/100 · Limit {naira(tierLimit(executor))}</small>
                        {executor?.profession && <small>{executor.profession}</small>}
                        {isConstruction && (
                          <small>{interest.conflictDeclaration ? 'Conflict declaration made, no undisclosed contractor relationship.' : 'No conflict declaration on record, ask in chat before agreeing.'}</small>
                        )}
                      </span>
                      <button className="btn btn-primary btn-small" onClick={() => openChat(interest.executorId)}>
                        {chat ? 'Open chat' : 'Start chat'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </article>
          )}

          {(visibleChats.length > 0) && (
            <article className="card">
              <h2>Chat inside this ticket</h2>
              {isCreator && visibleChats.length > 1 && (
                <div className="tabs">
                  {visibleChats.map((c) => (
                    <button
                      key={c.id}
                      className={activeChat?.id === c.id ? 'active' : ''}
                      onClick={() => setActiveChatId(c.id)}
                    >
                      {userById(db, c.executorId)?.name.split(' ')[0]}{c.status === 'closed' ? ' (closed)' : ''}
                    </button>
                  ))}
                </div>
              )}
              {activeChat && (
                <>
                  <div className="chat-box">
                    {messages.map((m) => (
                      <div key={m.id} className={`message ${m.senderId === 'system' ? 'system' : m.senderId === me?.id ? 'mine' : 'theirs'}`}>
                        {m.senderId !== 'system' && <small>{userById(db, m.senderId)?.name}</small>}
                        <p>{m.text}</p>
                        {m.mediaUrl && <img className="chat-media" src={m.mediaUrl} alt="Photo shared in ticket chat" loading="lazy" />}
                        {m.safetyFlags?.length > 0 && (
                          <div className="safety-flag"><strong>Safety flag, {m.safetyFlags.join(', ')}.</strong> Keep chat and payment inside MIDUMAN. Paying outside escrow loses protection.</div>
                        )}
                        {m.proposalAmount && m.proposalStatus === 'pending' && m.senderId !== me?.id && activeChat.status === 'open' && !ticket.agreedPrice && (
                          <button className="btn btn-primary btn-small" onClick={() => acceptPrice(m)}>
                            Accept {naira(m.proposalAmount)}
                          </button>
                        )}
                        {m.proposalStatus === 'accepted' && <small>Accepted</small>}
                      </div>
                    ))}
                    {messages.length === 0 && <p className="muted">No messages yet.</p>}
                  </div>
                  {activeChat.status === 'open' && (
                    <>
                      {scanMessage(draft).length > 0 && (
                        <div className="notice danger"><strong>Safety warning.</strong> This looks like {scanMessage(draft).join(', ')}. Never pay outside MIDUMAN escrow, protection ends off platform. The message will be flagged if sent.</div>
                      )}
                      <form className="chat-form" onSubmit={sendMessage}>
                        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message inside this ticket" />
                        <label className="btn btn-ghost file-btn">Photo<input type="file" accept="image/*" hidden onChange={attachChatImage} /></label>
                        <button className="btn btn-primary">Send</button>
                      </form>
                      {!ticket.agreedPrice && (
                        <div className="price-row">
                          <input
                            type="number"
                            min="1000"
                            step="500"
                            value={priceInput}
                            onChange={(e) => setPriceInput(e.target.value)}
                            placeholder={`Propose a price, offer is ${naira(ticket.offerAmount)}`}
                          />
                          <button className="btn btn-accent" onClick={proposePrice}>Propose price</button>
                        </div>
                      )}
                    </>
                  )}
                  {activeChat.status === 'closed' && <p className="muted">This chat is closed.</p>}
                </>
              )}
            </article>
          )}
        </div>

        <aside className="stack">
          <article className="card">
            <h2>Escrow</h2>
            {!ticket.agreedPrice && (
              <p className="muted">No price agreed yet. At the creator offer, the split would be:</p>
            )}
            <FeeTable price={ticket.agreedPrice || ticket.offerAmount} />
            {escrow ? (
              <div className="notice strong">
                Demo escrow {escrow.status}. Reference {escrow.id}. {naira(escrow.creatorPays)} held,
                executor receives {naira(escrow.executorReceives)} on success.
              </div>
            ) : (
              <p className="small muted">Mock escrow only. In production a licensed partner collects and pays out.</p>
            )}
            {isCreator && ticket.status === 'price-agreed' && (
              <button className="btn btn-primary btn-large full" disabled={busy} onClick={fundEscrow}>
                {busy ? 'Funding demo escrow' : `Pay ${naira(feeBreakdown(ticket.agreedPrice).creatorPays)} into demo escrow`}
              </button>
            )}
            {isAcceptedExecutor && ticket.status === 'price-agreed' && (
              <div className="notice">Price agreed. Do not start work until the creator funds escrow and it shows funded here.</div>
            )}
            {isAcceptedExecutor && ticket.status === 'escrow-funded' && (
              <button className="btn btn-primary btn-large full" onClick={startWork}>Escrow is funded, start work</button>
            )}
          </article>

          {isAcceptedExecutor && ['escrow-funded', 'in-progress'].includes(ticket.status) && (
            <article className="card">
              <h2>Mark delivered</h2>
              <form className="stack" onSubmit={markDelivered}>
                <label>Proof note
                  <textarea rows="3" value={proofNote} onChange={(e) => setProofNote(e.target.value)} placeholder="Who received it, where, and any receipt or photo reference." />
                </label>
                <h3>Delivery proof photo</h3>
                <p className="muted small">Required for item and inspection tickets. Proof media is timestamped with a demo location stamp, {ticket.destination || ticket.executionLocation}, and correlated with the delivery code.</p>
                <MediaPicker items={proofMedia} onChange={setProofMedia} stages={[['delivery', 'Delivery proof']]} say={say} label="Add proof photo" />
                <label>Delivery code from the receiver
                  <input required value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="4 digit code" inputMode="numeric" />
                </label>
                <button className="btn btn-primary btn-large btn-submit">Mark delivered</button>
              </form>
            </article>
          )}

          {isCreator && ticket.status === 'delivered' && (
            <article className="card">
              <h2>Confirm delivery</h2>
              <p className="muted">Confirm only if the work is truly done. Confirming releases {naira(escrow?.executorReceives)} to the executor.</p>
              <button className="btn btn-primary btn-large full" disabled={busy} onClick={confirmAndRelease}>
                {busy ? 'Releasing' : 'Confirm success and release payment'}
              </button>
            </article>
          )}

          {dispute && (
            <article className="card">
              <h2>Dispute evidence timeline</h2>
              <EvidencePack db={db} ticket={ticket} />
            </article>
          )}
          {(isCreator || isAcceptedExecutor) && funded && ticket.status !== 'disputed' && (
            <article className="card">
              <h2>Problem?</h2>
              <form className="stack" onSubmit={openDispute}>
                <label>Dispute reason
                  <textarea required rows="3" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="What went wrong, with facts." />
                </label>
                <button className="btn btn-danger btn-submit">Open dispute and freeze escrow</button>
              </form>
              <EvidencePack db={db} ticket={ticket} />
            </article>
          )}

          {ticket.status === 'completed' && (isCreator || isAcceptedExecutor) && (
            <article className="card">
              <h2>Rate {userById(db, otherPartyId)?.name}</h2>
              {myRating ? (
                <p className="muted">You rated {myRating.score} stars. {myRating.review}</p>
              ) : (
                <form className="stack" onSubmit={submitRating}>
                  <label>Stars
                    <select value={rating} onChange={(e) => setRating(e.target.value)}>
                      {[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} stars</option>)}
                    </select>
                  </label>
                  <label>Review
                    <textarea rows="3" value={review} onChange={(e) => setReview(e.target.value)} placeholder="How did it go?" />
                  </label>
                  <button className="btn btn-primary btn-submit">Submit rating</button>
                </form>
              )}
              <div className="stack">
                {db.ratings.filter((r) => r.ticketId === ticket.id).map((r) => (
                  <p key={r.id} className="small muted">{userById(db, r.raterId)?.name} rated {r.score} stars. {r.review}</p>
                ))}
              </div>
            </article>
          )}

          {me && (
            <article className="card">
              <h3>Report or block</h3>
              <p className="muted small">Report scams, off-platform payment pressure, fake tickets or unsafe behaviour. MIDUMAN admin reviews reports with the media evidence pack.</p>
              <label>Report reason, optional
                <textarea rows="2" value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="What happened?" />
              </label>
              <div className="action-row action-row-compact">
                <button className="btn btn-ghost btn-small" onClick={reportTicket}>Report ticket</button>
                {!isCreator && <button className="btn btn-ghost btn-small" onClick={() => reportUser(ticket.creatorId)}>Report creator</button>}
                {ticket.acceptedExecutorId && !isAcceptedExecutor && <button className="btn btn-ghost btn-small" onClick={() => reportUser(ticket.acceptedExecutorId)}>Report executor</button>}
                {!isCreator && <button className="btn btn-danger btn-small" onClick={() => blockUser(ticket.creatorId)}>Block creator</button>}
                {ticket.acceptedExecutorId && !isAcceptedExecutor && <button className="btn btn-danger btn-small" onClick={() => blockUser(ticket.acceptedExecutorId)}>Block executor</button>}
              </div>
            </article>
          )}
          <article className="card">
            <h3>Test both sides</h3>
            <p className="muted small">
              Use the Act as switcher in the header. Creator opens chats and funds escrow.
              Executor expresses interest, waits for the chat, then delivers with the code.
            </p>
            <div className="action-row action-row-compact">
              <button className="btn btn-ghost btn-small" onClick={() => setCurrentUserId(ticket.creatorId)}>Act as creator</button>
              {interests[0] && (
                <button className="btn btn-ghost btn-small" onClick={() => setCurrentUserId(interests[0].executorId)}>Act as interested executor</button>
              )}
            </div>
          </article>
        </aside>
      </div>
    </section>
  );
}

function Profile({ db, me, update, say, setCurrentUserId, go, resetDemo }) {
  const [form, setForm] = useState({
    name: me.name,
    phone: me.phone,
    homeLocation: me.homeLocation,
    locationsServed: me.locationsServed,
    categoriesFollowed: me.categoriesFollowed,
  });
  const [bank, setBank] = useState(me.bank || { bankName: 'GTBank', accountNumber: '', accountName: me.name });
  const [settings, setSettings] = useState({ ticketAlerts: true, chatAlerts: true, moneyAlerts: true });
  const toggle = (key, value) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const saveProfile = (e) => {
    e.preventDefault();
    update((next) => Object.assign(next.users.find((u) => u.id === me.id), form));
    say('Profile saved.');
  };

  const saveBank = async (e) => {
    e.preventDefault();
    const result = await payments.verifyBankAccount(bank.bankName, bank.accountNumber, bank.accountName);
    if (!result.valid) return say(result.message);
    update((next) => {
      const user = next.users.find((u) => u.id === me.id);
      user.bank = { ...bank, verified: true };
      if (user.tier < 1) user.tier = 1;
    });
    say('Payout account saved. You are now Tier 1, payout ready, in the demo.');
  };

  const myTickets = db.tickets.filter((t) => t.creatorId === me.id);
  const myWork = db.tickets.filter((t) => t.acceptedExecutorId === me.id);
  const myInterests = db.interests.filter((i) => i.executorId === me.id);
  const received = db.payouts.filter((p) => p.userId === me.id);
  const totalReceived = received.reduce((sum, p) => sum + p.amount, 0);
  const reviews = db.ratings.filter((r) => r.ratedId === me.id);
  const activity = [
    ...myTickets.map((t) => ({ id: `c-${t.id}`, ticket: t, label: 'You created this ticket' })),
    ...myWork.map((t) => ({ id: `w-${t.id}`, ticket: t, label: 'You are the accepted executor' })),
  ].filter((a, i, arr) => arr.findIndex((x) => x.ticket.id === a.ticket.id) === i).slice(0, 6);

  const trust = trustBreakdown(db, me);
  const trustScore = trust.score;
  const nextTier = me.tier >= 2
    ? 'Highest tier reached. Higher value tickets unlocked in production.'
    : me.tier === 1
      ? 'Add ID verification at launch to reach Tier 2 and higher ticket limits.'
      : 'Verify your payout bank account below to reach Tier 1.';
  const tierProgress = me.tier >= 2 ? 100 : me.tier === 1 ? 66 : 33;

  return (
    <section className="section account-page">
      <div className="account-hero">
        <div className="account-identity">
          <span className="account-avatar-wrap">
            <Avatar user={me} size={84} />
            {me.tier >= 2 && <span className="verified-badge" title="ID verified"><Icon name="check" size={14} /></span>}
          </span>
          <div>
            <p className="eyebrow light">Your account</p>
            <h1>{me.name}</h1>
            <p className="account-sub">
              <Icon name="pin" size={15} /> {me.homeLocation} · Joined {me.joined}
            </p>
            <p className="account-sub">{me.email} · {me.phone}</p>
            {me.profession && <p className="account-sub">{me.profession}</p>}
            <span className="tier-badge"><Icon name="shield" size={15} /> {tierLabel(me.tier)}</span>
          </div>
        </div>
        <div className="account-hero-stats">
          <div><strong><Icon name="star" size={17} /> {me.rating}</strong><span>Rating</span></div>
          <div><strong>{me.completed}</strong><span>Completed</span></div>
          <div><strong>{myTickets.length}</strong><span>Tickets posted</span></div>
          <div><strong>{naira(totalReceived)}</strong><span>Received, demo</span></div>
        </div>
      </div>

      <div className="account-grid">
        <div className="stack">
          <article className="card trust-card-panel">
            <div className="section-head">
              <h2>Trust and verification</h2>
              <strong className="trust-score">{trustScore}<small>/100</small></strong>
            </div>
            <div className="progress-track" aria-label={`Trust score ${trustScore} of 100`}>
              <span style={{ width: `${trustScore}%` }} />
            </div>
            <ol className="tier-steps">
              {['Tier 0, registered', 'Tier 1, payout ready', 'Tier 2, ID verified'].map((label, i) => (
                <li key={label} className={i <= me.tier ? 'done' : ''}>
                  <span>{i <= me.tier ? <Icon name="check" size={13} /> : i}</span>{label}
                </li>
              ))}
            </ol>
            <div className="progress-track slim"><span style={{ width: `${tierProgress}%` }} /></div>
            <p className="muted small">{nextTier}</p>
            <p className="small"><strong>Your ticket value limit, {naira(tierLimit(me))}.</strong> Tier 0 up to {naira(TIER_LIMITS[0])}, Tier 1 up to {naira(TIER_LIMITS[1])}, Tier 2 up to {naira(TIER_LIMITS[2])} in the demo.</p>
            <ul className="trust-parts">
              {trust.parts.map(([label, value]) => <li key={label}><span>{label}</span><strong>{value > 0 ? `+${value}` : value}</strong></li>)}
            </ul>
            <p className="muted small">Trust score explained. Verification, completed tickets, rating and verified payout bank raise it. Disputes lower it. You have {trust.disputes} dispute{trust.disputes === 1 ? '' : 's'} on record. {isNewAccount(me) ? 'New account caution applies until you complete 3 tickets.' : 'Established account.'}</p>
            {me.tier < 2 && (
              <button className="btn btn-accent" onClick={() => {
                if (me.tier < 1) return say('Verify your payout bank account first to reach Tier 1.');
                update((next) => { next.users.find((u) => u.id === me.id).tier = 2; });
                say('Demo ID verification passed. You are Tier 2. Production uses a licensed ID verification provider.');
              }}>Verify ID for Tier 2, demo</button>
            )}
          </article>

          <article className="card">
            <div className="section-head">
              <h2>Your tickets</h2>
              <button className="link-button" onClick={() => go('feed')}>Browse all</button>
            </div>
            <div className="mini-stats">
              <div><strong>{myTickets.length}</strong><span>Created</span></div>
              <div><strong>{myWork.length}</strong><span>Accepted work</span></div>
              <div><strong>{myInterests.length}</strong><span>Interest sent</span></div>
            </div>
            {activity.length === 0 ? (
              <div className="empty compact">
                <strong>No ticket activity yet.</strong>
                <p>Post a ticket or express interest in one near you.</p>
                <button className="btn btn-primary" onClick={() => go('create')}>Post a ticket</button>
              </div>
            ) : (
              <div className="stack">
                {activity.map(({ id, ticket, label }) => (
                  <button key={id} className="account-row" onClick={() => go('ticket', ticket.id)}>
                    <span>
                      <strong>{ticket.name}</strong>
                      <small>{label} · {ticket.executionLocation}</small>
                    </span>
                    <StatusTag status={ticket.status} />
                  </button>
                ))}
              </div>
            )}
          </article>

          <article className="card">
            <h2>Reviews about you</h2>
            {reviews.length === 0 ? (
              <p className="muted">No reviews yet in this demo. Completed tickets bring ratings from the other side.</p>
            ) : (
              <div className="stack">
                {reviews.map((r) => (
                  <div className="review-row" key={r.id}>
                    <Avatar user={userById(db, r.raterId)} size={36} />
                    <div>
                      <strong>{userById(db, r.raterId)?.name} · <Icon name="star" size={13} /> {r.score}</strong>
                      <p className="muted small">{r.review || 'No written review.'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>

          <form className="card stack form-card" onSubmit={saveProfile}>
            <h2>Profile details</h2>
            <div className="form-grid">
              <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            </div>
            <label>Home location
              <select value={form.homeLocation} onChange={(e) => setForm({ ...form, homeLocation: e.target.value })}>
                {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </label>
            <fieldset>
              <legend>Locations you serve</legend>
              <p className="muted small">You get notified for new tickets in these places. Selected, {form.locationsServed.length}.</p>
              <div className="check-grid">
                {LOCATIONS.map((l) => (
                  <label key={l} className={`check-label chip-check ${form.locationsServed.includes(l) ? 'on' : ''}`}>
                    <input type="checkbox" checked={form.locationsServed.includes(l)} onChange={() => toggle('locationsServed', l)} />
                    {l}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Categories you follow</legend>
              <div className="check-grid">
                {CATEGORIES.map((c) => (
                  <label key={c.id} className={`check-label chip-check ${form.categoriesFollowed.includes(c.id) ? 'on' : ''}`}>
                    <input type="checkbox" checked={form.categoriesFollowed.includes(c.id)} onChange={() => toggle('categoriesFollowed', c.id)} />
                    {c.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="btn btn-primary btn-submit">Save profile</button>
          </form>
        </div>

        <div className="stack">
          <form className="card stack form-card payout-card" onSubmit={saveBank}>
            <p className="eyebrow">Payouts</p>
            <h2>Payout bank account</h2>
            {me.bank?.verified ? (
              <div className="bank-summary">
                <span className="category-icon"><Icon name="wallet" size={22} /></span>
                <div>
                  <strong>{me.bank.bankName}</strong>
                  <p className="muted small">Account ending {me.bank.accountNumber.slice(-4)} · {me.bank.accountName}</p>
                  <span className="verified-line"><Icon name="check" size={14} /> Verified for demo payout</span>
                </div>
              </div>
            ) : (
              <div className="notice">No payout account yet. Add one to reach Tier 1 and receive payment for tickets you execute.</div>
            )}
            <p className="muted small">Payout goes only to an account whose name matches your verified name. Demo check only.</p>
            <label>Bank
              <select value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })}>
                {['GTBank', 'Access Bank', 'First Bank', 'Zenith Bank', 'UBA', 'Opay', 'Moniepoint', 'Kuda'].map((b) => <option key={b}>{b}</option>)}
              </select>
            </label>
            <label>Account number
              <input value={bank.accountNumber} onChange={(e) => setBank({ ...bank, accountNumber: e.target.value })} placeholder="10 digits" inputMode="numeric" />
            </label>
            <label>Account name
              <input value={bank.accountName} onChange={(e) => setBank({ ...bank, accountName: e.target.value })} />
            </label>
            <button className="btn btn-primary btn-submit">Verify and save payout account</button>
            <button type="button" className="btn btn-ghost" onClick={() => go('wallet')}>Open wallet and history</button>
          </form>

          <article className="card">
            <h2>Settings</h2>
            <div className="settings-list">
              {[
                ['ticketAlerts', 'New ticket alerts', 'Tickets posted in locations you serve'],
                ['chatAlerts', 'Chat alerts', 'New messages inside your tickets'],
                ['moneyAlerts', 'Money alerts', 'Escrow funded, released and refunds'],
              ].map(([key, label, sub]) => (
                <label className="setting-row" key={key}>
                  <span><strong>{label}</strong><small>{sub}</small></span>
                  <input
                    type="checkbox"
                    className="switch"
                    checked={settings[key]}
                    onChange={() => { setSettings({ ...settings, [key]: !settings[key] }); say('Preference saved for this demo session.'); }}
                  />
                </label>
              ))}
              <div className="setting-row">
                <span><strong>Security</strong><small>Phone verification and ID checks arrive with the real backend.</small></span>
                <span className="status">{tierLabel(me.tier).split(',')[0]}</span>
              </div>
              <button type="button" className="setting-row as-button" onClick={() => go('notifications')}>
                <span><strong>Notification inbox</strong><small>Review ticket and money updates</small></span>
                <Icon name="chevR" size={18} />
              </button>
            </div>
          </article>

          <article className="card">
            <h2>Blocked users</h2>
            {(db.blocks || []).filter((b) => b.blockerId === me.id).length === 0
              ? <p className="muted small">Nobody blocked. Block from any ticket page if someone pressures you to pay outside escrow.</p>
              : (db.blocks || []).filter((b) => b.blockerId === me.id).map((b) => (
                <div className="ledger-row" key={b.id}>
                  <span><strong>{userById(db, b.blockedId)?.name}</strong><small>Blocked {new Date(b.createdAt).toLocaleDateString('en-NG')}</small></span>
                  <button className="btn btn-ghost btn-small" onClick={() => update((next) => { next.blocks = next.blocks.filter((x) => x.id !== b.id); })}>Unblock</button>
                </div>
              ))}
          </article>
          <article className="card danger-zone">
            <h2>Session</h2>
            <p className="muted small">Sign out of this demo account, or reset all demo data back to the seeded tickets.</p>
            <p className="small muted">MIDUMAN {DEMO_VERSION}. If your installed app shows an older version, close and reopen it to update.</p>
            <div className="action-row action-row-compact">
              <button className="btn btn-ghost" onClick={() => { setCurrentUserId(null); go('home'); say('Signed out.'); }}>Sign out</button>
              <button className="btn btn-danger" onClick={() => { resetDemo(); go('home'); say('Demo data reset.'); }}>Reset demo data</button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function Wallet({ db, me, go }) {
  const received = db.payouts.filter((p) => p.userId === me.id);
  const paidEscrows = db.escrows.filter((e) => {
    const t = db.tickets.find((x) => x.id === e.ticketId);
    return t?.creatorId === me.id;
  });
  const pendingAsExecutor = db.escrows.filter((e) => {
    const t = db.tickets.find((x) => x.id === e.ticketId);
    return t?.acceptedExecutorId === me.id && ['funded', 'frozen'].includes(e.status);
  });
  const totalReceived = received.reduce((sum, p) => sum + p.amount, 0);
  return (
    <section className="section">
      <PageHead eyebrow="Money" title="Wallet"
        sub="Demo ledger. In production the payment partner moves the money and MIDUMAN keeps the record."
        action={<button className="btn btn-ghost" onClick={() => go('profile')}>Payout account</button>} />
      <div className="stat-grid">
        <div className="card stat"><span>Received in demo</span><strong>{naira(totalReceived)}</strong></div>
        <div className="card stat"><span>Escrow you funded</span><strong>{naira(paidEscrows.reduce((s, e) => s + e.creatorPays, 0))}</strong></div>
        <div className="card stat"><span>Held for your work</span><strong>{naira(pendingAsExecutor.reduce((s, e) => s + e.executorReceives, 0))}</strong></div>
      </div>
      <div className="detail-grid">
        <article className="card">
          <h2>Payouts and refunds to you</h2>
          {received.length === 0 && <p className="muted">Nothing yet. Complete a ticket as executor to see a demo payout here.</p>}
          <div className="stack">
            {received.map((p) => (
              <div className="ledger-row" key={p.id}>
                <span><strong>{p.kind === 'refund' ? 'Refund' : 'Payout'}</strong><small>{p.ticketName} · {p.id}</small></span>
                <strong>{naira(p.amount)}</strong>
              </div>
            ))}
          </div>
        </article>
        <article className="card">
          <h2>Escrow you funded as creator</h2>
          {paidEscrows.length === 0 && <p className="muted">No funded escrow yet.</p>}
          <div className="stack">
            {paidEscrows.map((e) => {
              const t = db.tickets.find((x) => x.id === e.ticketId);
              return (
                <button className="ledger-row as-button" key={e.id} onClick={() => go('ticket', e.ticketId)}>
                  <span><strong>{t?.name}</strong><small>{e.id} · {e.status}</small></span>
                  <strong>{naira(e.creatorPays)}</strong>
                </button>
              );
            })}
          </div>
        </article>
      </div>
    </section>
  );
}

function Notifications({ db, me, update, go }) {
  const list = db.notifications.filter((n) => n.userId === me.id);
  const markAll = () =>
    update((next) => next.notifications.forEach((n) => { if (n.userId === me.id) n.read = true; }));
  return (
    <section className="section narrow">
      <PageHead eyebrow="Inbox" title="Alerts"
        sub="Ticket interest, chats, escrow and payout updates."
        action={<button className="btn btn-ghost" onClick={markAll}>Mark all read</button>} />
      <div className="stack">
        {list.length === 0 && <div className="card empty"><strong>No alerts yet.</strong><p>New ticket activity will show here.</p></div>}
        {list.map((n) => (
          <button
            key={n.id}
            className={`card notification ${n.read ? '' : 'unread'}`}
            onClick={() => {
              update((next) => { const x = next.notifications.find((y) => y.id === n.id); if (x) x.read = true; });
              if (n.ticketId) go('ticket', n.ticketId);
            }}
          >
            <span>{n.text}</span>
            <small>{new Date(n.createdAt).toLocaleString('en-NG')}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function Admin({ db, update, go, say }) {
  const openDisputes = db.disputes.filter((d) => d.status === 'open');
  const openReports = (db.reports || []).filter((r) => r.status === 'open');
  const flaggedMessages = db.messages.filter((m) => m.safetyFlags?.length);
  const feesEarned = db.escrows
    .filter((e) => ['released', 'partially-settled'].includes(e.status))
    .reduce((s, e) => s + e.midumanKeeps, 0);
  const held = db.escrows.filter((e) => ['funded', 'frozen'].includes(e.status));

  const resolve = async (dispute, decision) => {
    const ticket = db.tickets.find((t) => t.id === dispute.ticketId);
    const escrow = db.escrows.find((e) => e.ticketId === ticket.id);
    let payout = null;
    let refund = null;
    if (decision === 'release') payout = await payments.releaseEscrow(escrow);
    if (decision === 'refund') refund = await payments.refundEscrow(escrow);
    if (decision === 'split') {
      payout = { ...(await payments.releaseEscrow(escrow)), amount: Math.round(escrow.executorReceives / 2) };
      refund = { ...(await payments.refundEscrow(escrow, Math.round(escrow.creatorPays / 2))) };
    }
    update((next) => {
      const d = next.disputes.find((x) => x.id === dispute.id);
      d.status = 'resolved';
      d.decision = decision;
      d.resolvedAt = new Date().toISOString();
      const t = next.tickets.find((x) => x.id === ticket.id);
      const e2 = next.escrows.find((x) => x.id === escrow.id);
      if (decision === 'release') {
        t.status = 'completed';
        e2.status = 'released';
        next.payouts.unshift({ ...payout, kind: 'payout', userId: t.acceptedExecutorId, ticketName: t.name });
      } else if (decision === 'refund') {
        t.status = 'refunded';
        e2.status = 'refunded';
        next.payouts.unshift({ ...refund, kind: 'refund', userId: t.creatorId, ticketName: t.name });
      } else {
        t.status = 'partially-settled';
        e2.status = 'partially-settled';
        next.payouts.unshift({ ...payout, kind: 'payout', userId: t.acceptedExecutorId, ticketName: t.name });
        next.payouts.unshift({ ...refund, kind: 'refund', userId: t.creatorId, ticketName: t.name });
      }
      notify(next, t.creatorId, `Dispute decided, ${decision}, on, ${t.name}.`, t.id);
      notify(next, t.acceptedExecutorId, `Dispute decided, ${decision}, on, ${t.name}.`, t.id);
    });
    say(`Dispute resolved by ${decision}.`);
  };

  return (
    <section className="section admin-page">
      <PageHead eyebrow="Operations" title="Admin"
        sub="Demo operations view. Dispute decisions move demo money only." />
      <div className="stat-grid">
        <div className="card stat"><span>Users</span><strong>{db.users.length}</strong></div>
        <div className="card stat"><span>Tickets</span><strong>{db.tickets.length}</strong></div>
        <div className="card stat"><span>Open disputes</span><strong>{openDisputes.length}</strong></div>
        <div className="card stat"><span>Open reports</span><strong>{openReports.length}</strong></div>
        <div className="card stat"><span>Flagged chat messages</span><strong>{flaggedMessages.length}</strong></div>
        <div className="card stat"><span>Escrow currently held</span><strong>{naira(held.reduce((s, e) => s + e.creatorPays, 0))}</strong></div>
        <div className="card stat"><span>Fees earned, released tickets</span><strong>{naira(feesEarned)}</strong></div>
        <div className="card stat"><span>Demo payouts and refunds</span><strong>{naira(db.payouts.reduce((s, p) => s + p.amount, 0))}</strong></div>
      </div>

      <article className="card">
        <h2>Dispute queue</h2>
        {openDisputes.length === 0 && <p className="muted">No open disputes. Open one from a funded ticket to test resolution.</p>}
        <div className="stack">
          {openDisputes.map((d) => {
            const ticket = db.tickets.find((t) => t.id === d.ticketId);
            const escrow = db.escrows.find((e) => e.ticketId === d.ticketId);
            const chat = db.chats.find((c) => c.ticketId === d.ticketId && c.executorId === ticket?.acceptedExecutorId);
            const evidence = chat ? db.messages.filter((m) => m.chatId === chat.id) : [];
            return (
              <div className="dispute-box" key={d.id}>
                <div className="section-head">
                  <strong>{ticket?.name}</strong>
                  <button className="link-button" onClick={() => go('ticket', d.ticketId)}>Open ticket</button>
                </div>
                <p className="muted">Opened by {userById(db, d.openedBy)?.name}. Reason, {d.reason}</p>
                {escrow && <FeeTable price={escrow.agreedPrice} />}
                {ticket?.proofNote && <p className="small muted">Proof note, {ticket.proofNote}</p>}
                {ticket && <EvidencePack db={db} ticket={ticket} />}
                <details>
                  <summary>Chat evidence, {evidence.length} messages</summary>
                  <div className="chat-box small">
                    {evidence.map((m) => (
                      <p key={m.id}><strong>{m.senderId === 'system' ? 'System' : userById(db, m.senderId)?.name}.</strong> {m.text}{m.safetyFlags?.length ? ` [Safety flag, ${m.safetyFlags.join(', ')}]` : ''}</p>
                    ))}
                  </div>
                </details>
                <div className="action-row action-row-compact">
                  <button className="btn btn-primary btn-small" onClick={() => resolve(d, 'release')}>Release to executor</button>
                  <button className="btn btn-ghost btn-small" onClick={() => resolve(d, 'refund')}>Refund creator</button>
                  <button className="btn btn-accent btn-small" onClick={() => resolve(d, 'split')}>Split 50, 50</button>
                </div>
              </div>
            );
          })}
        </div>
      </article>

      <article className="card">
        <h2>Reports queue</h2>
        {openReports.length === 0 && <p className="muted">No open reports. Reports from ticket pages land here for review.</p>}
        <div className="stack">
          {openReports.map((r) => {
            const t = db.tickets.find((x) => x.id === r.ticketId);
            return (
              <div className="dispute-box" key={r.id}>
                <strong>{r.kind === 'user' ? 'User report' : 'Ticket report'} · {t?.name || 'Ticket removed'}</strong>
                <p className="muted">Reported by {userById(db, r.reporterId)?.name} against {userById(db, r.reportedUserId)?.name}. {r.reason}</p>
                <div className="action-row action-row-compact">
                  {t && <button className="btn btn-ghost btn-small" onClick={() => go('ticket', t.id)}>Open ticket and evidence</button>}
                  <button className="btn btn-primary btn-small" onClick={() => { update((next) => { const x = next.reports.find((y) => y.id === r.id); if (x) x.status = 'actioned'; }); say('Report marked actioned.'); }}>Mark actioned</button>
                  <button className="btn btn-ghost btn-small" onClick={() => { update((next) => { const x = next.reports.find((y) => y.id === r.id); if (x) x.status = 'dismissed'; }); say('Report dismissed.'); }}>Dismiss</button>
                </div>
              </div>
            );
          })}
        </div>
        {flaggedMessages.length > 0 && (
          <details>
            <summary>Flagged chat messages, {flaggedMessages.length}</summary>
            <div className="chat-box small">
              {flaggedMessages.map((m) => <p key={m.id}><strong>{userById(db, m.senderId)?.name}.</strong> {m.text} [Flag, {m.safetyFlags.join(', ')}]</p>)}
            </div>
          </details>
        )}
      </article>

      <article className="card">
        <h2>All tickets</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Ticket</th><th>Creator</th><th>Location</th><th>Status</th><th>Amount</th><th /></tr></thead>
            <tbody>
              {db.tickets.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td>{userById(db, t.creatorId)?.name}</td>
                  <td>{t.executionLocation}</td>
                  <td><StatusTag status={t.status} /></td>
                  <td>{naira(t.agreedPrice || t.offerAmount)}</td>
                  <td><button className="link-button" onClick={() => go('ticket', t.id)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="card">
        <h2>Ledger</h2>
        {db.escrows.length === 0 && <p className="muted">No escrow records yet.</p>}
        <div className="stack">
          {db.escrows.map((e) => {
            const t = db.tickets.find((x) => x.id === e.ticketId);
            return (
              <div className="ledger-row" key={e.id}>
                <span><strong>{t?.name}</strong><small>{e.id} · {e.status} · fee {naira(e.midumanKeeps)}</small></span>
                <strong>{naira(e.creatorPays)}</strong>
              </div>
            );
          })}
          {db.payouts.map((p) => (
            <div className="ledger-row" key={p.id}>
              <span><strong>{p.kind === 'refund' ? 'Refund' : 'Payout'} to {userById(db, p.userId)?.name}</strong><small>{p.ticketName} · {p.id}</small></span>
              <strong>{naira(p.amount)}</strong>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
