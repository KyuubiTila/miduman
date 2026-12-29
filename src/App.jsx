import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, LOCATIONS, categoryIsItem, categoryName } from './lib/seed.js';
import { feeBreakdown, naira, payments } from './lib/payments.js';
import { STATUS_LABELS, notify, uid, useDb } from './lib/store.js';

const userById = (db, id) => db.users.find((u) => u.id === id);
const initials = (name) => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
const tierLabel = (tier) => ['Tier 0, registered', 'Tier 1, payout ready', 'Tier 2, ID verified'][tier] || `Tier ${tier}`;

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
      <div><span>Creator fee, 10 percent</span><span>{naira(b.creatorFee)}</span></div>
      <div className="fee-total"><span>Creator pays into escrow</span><strong>{naira(b.creatorPays)}</strong></div>
      <div><span>Executor fee, 10 percent</span><span>{naira(b.executorFee)}</span></div>
      <div className="fee-total"><span>Executor receives on success</span><strong>{naira(b.executorReceives)}</strong></div>
      <div><span>MIDUMAN keeps in total</span><span>{naira(b.midumanKeeps)}</span></div>
    </div>
  );
}

function TicketCard({ db, ticket, onOpen }) {
  const creator = userById(db, ticket.creatorId);
  const interest = db.interests.filter((i) => i.ticketId === ticket.id).length;
  return (
    <article className="card ticket-card" onClick={() => onOpen(ticket.id)}>
      <div className="ticket-card-top">
        <span className="category-label">{categoryName(ticket.category)}</span>
        <StatusTag status={ticket.status} />
      </div>
      <h3>{ticket.name}</h3>
      <p className="muted clamp">{ticket.brief}</p>
      <div className="ticket-meta">
        <span>{ticket.executionLocation}{ticket.destination ? ` to ${ticket.destination}` : ''}</span>
        <span>Deadline {ticket.deadline}</span>
      </div>
      <div className="ticket-card-foot">
        <span className="person"><Avatar user={creator} size={28} /> {creator?.name} · ★ {creator?.rating}</span>
        <span className="interest-count">{interest} interested</span>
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

  const go = (name, ticketId = null) => {
    setView({ name, ticketId });
    window.scrollTo({ top: 0 });
  };
  const say = (text) => {
    setToast(text);
    setTimeout(() => setToast(''), 3600);
  };

  return (
    <div className="app">
      <div className="demo-banner">
        Demo mode. Accounts, tickets and escrow are simulated in your browser. No real money moves.
        {installEvent && (
          <button className="install-btn" onClick={installApp}>Install MIDUMAN app</button>
        )}
      </div>
      <header className="header">
        <button className="logo" onClick={() => go('home')}>MIDU<span>MAN</span></button>
        <nav className="nav">
          <button className={view.name === 'feed' ? 'active' : ''} onClick={() => go('feed')}>Tickets</button>
          <button className={view.name === 'create' ? 'active' : ''} onClick={() => go('create')}>Post a ticket</button>
          <button className={view.name === 'wallet' ? 'active' : ''} onClick={() => go('wallet')}>Wallet</button>
          <button className={view.name === 'notifications' ? 'active' : ''} onClick={() => go('notifications')}>
            Alerts{unread ? ` (${unread})` : ''}
          </button>
          {me?.role === 'admin' && (
            <button className={view.name === 'admin' ? 'active' : ''} onClick={() => go('admin')}>Admin</button>
          )}
        </nav>
        <div className="account-box">
          {me ? (
            <>
              <button className="person-button" onClick={() => go('profile')}>
                <Avatar user={me} size={32} />
                <span>{me.name.split(' ')[0]}</span>
              </button>
              <label className="switcher">
                <span>Act as</span>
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
      </header>

      <main>
        {view.name === 'home' && <Home db={db} go={go} />}
        {view.name === 'feed' && <Feed db={db} go={go} me={me} />}
        {view.name === 'create' && (
          <CreateTicket db={db} me={me} update={update} go={go} say={say} />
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

      <footer className="footer">
        <div>
          <strong>MIDUMAN</strong>
          <p>The middleman between the person who needs it done and the person who is there.</p>
        </div>
        <div>
          <p>Escrow through a licensed payment partner at launch. Demo build, no real payments.</p>
          <button className="link-button" onClick={() => { resetDemo(); go('home'); say('Demo data reset.'); }}>
            Reset demo data
          </button>
        </div>
      </footer>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Home({ db, go }) {
  const live = db.tickets.filter((t) => ['live', 'in-discussion'].includes(t.status)).slice(0, 3);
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
          <div className="hero-actions">
            <button className="btn btn-primary btn-large" onClick={() => go('create')}>Post a ticket</button>
            <button className="btn btn-ghost btn-large" onClick={() => go('feed')}>Browse tickets near you</button>
          </div>
          <p className="hero-note">Example: you are in Victoria Island and need a bag brought from FUTA, Akure to Lagos. Someone already travelling that route can carry it, with the money held safely in the middle.</p>
        </div>
        <div className="hero-panel card">
          <h2>How the fee works</h2>
          <p className="muted">MIDUMAN takes 10 percent from each side, 20 percent in total. Shown clearly before anyone pays.</p>
          <FeeTable price={100000} />
          <p className="small muted">On an agreed price of {naira(100000)}, the creator pays {naira(110000)}, the executor receives {naira(90000)}, MIDUMAN keeps {naira(20000)}.</p>
        </div>
      </section>

      <section className="section">
        <h2>How it works</h2>
        <div className="steps">
          {[
            ['1. Post a ticket', 'Name the need, write the brief, set the execution location and the amount you are willing to pay.'],
            ['2. People there respond', 'Users in that location are notified. Interested executors show as a count on your ticket. They cannot message you first.'],
            ['3. You open the chats', 'Only you, the creator, can open a private chat with each interested person, inside the ticket. Agree the price there.'],
            ['4. Pay into escrow', 'You pay the agreed price plus 10 percent. The executor sees proof the money is held before starting work.'],
            ['5. Confirm and release', 'The executor delivers with proof and your delivery code. You confirm, MIDUMAN releases payment minus the executor 10 percent.'],
          ].map(([title, text]) => (
            <article className="card step" key={title}><h3>{title}</h3><p className="muted">{text}</p></article>
          ))}
        </div>
      </section>

      <section className="section split">
        <div>
          <h2>Why escrow matters</h2>
          <p className="muted">
            The person paying fears losing money to a stranger. The person doing the work fears not being paid.
            MIDUMAN holds the money in the middle through a licensed payment partner, so neither side has to trust
            the other with cash up front. Deals agreed outside the app are not protected.
          </p>
          <ul className="check-list">
            <li>No work before escrow is funded</li>
            <li>Delivery code and photo proof on item tickets</li>
            <li>Contents declaration, unknown sealed packages are banned</li>
            <li>Dispute freezes release until MIDUMAN decides</li>
            <li>Payout only to a bank account matching the verified name</li>
          </ul>
        </div>
        <div className="card">
          <h3>Categories at launch</h3>
          <div className="category-grid">
            {CATEGORIES.map((c) => (
              <div key={c.id} className="category-item">
                <strong>{c.name}</strong>
                <p className="muted small">{c.blurb}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Live tickets</h2>
          <button className="link-button" onClick={() => go('feed')}>See all tickets</button>
        </div>
        <div className="ticket-grid">
          {live.map((t) => <TicketCard key={t.id} db={db} ticket={t} onOpen={(id) => go('ticket', id)} />)}
        </div>
      </section>
    </>
  );
}

function Feed({ db, go, me }) {
  const [location, setLocation] = useState('all');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const tickets = useMemo(
    () =>
      db.tickets.filter((t) => {
        if (location !== 'all' && t.executionLocation !== location) return false;
        if (category !== 'all' && t.category !== category) return false;
        if (onlyMine && me && t.creatorId !== me.id) return false;
        if (query && !`${t.name} ${t.brief} ${t.executionLocation}`.toLowerCase().includes(query.toLowerCase())) return false;
        return true;
      }),
    [db.tickets, location, category, query, onlyMine, me],
  );
  return (
    <section className="section">
      <h1>Tickets</h1>
      <p className="muted">Filter by where the work happens. Express interest, and the creator decides who to chat with.</p>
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
      {tickets.length === 0 ? (
        <div className="card empty">No tickets match. Try another location, or post the first ticket there.</div>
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
        joined: '2026',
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
      <h1>{mode === 'signin' ? 'Sign in' : 'Create your account'}</h1>
      <p className="muted">Demo auth only. No password is stored or checked in this prototype.</p>
      <div className="tabs">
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
          <button className="btn btn-primary btn-large">Create demo account</button>
        </form>
      )}
    </section>
  );
}

function CreateTicket({ db, me, update, go, say }) {
  const [form, setForm] = useState({
    name: '',
    brief: '',
    category: 'travel-carry',
    executionLocation: 'FUTA, Akure',
    destination: '',
    offerAmount: '',
    deadline: '',
    contentsDeclaration: '',
  });
  if (!me) return null;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const needsContents = categoryIsItem(form.category);

  const submit = (e) => {
    e.preventDefault();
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
        status: 'live',
        acceptedExecutorId: null,
        agreedPrice: null,
        deliveryCode: String(Math.floor(1000 + Math.random() * 9000)),
        createdAt: new Date().toISOString(),
      });
      next.users
        .filter((u) => u.id !== me.id && u.locationsServed.includes(form.executionLocation))
        .forEach((u) => notify(next, u.id, `New ${categoryName(form.category)} ticket near ${form.executionLocation}. ${form.name}`, id));
    });
    say('Ticket is live. People in that location have been notified in the demo.');
    go('ticket', id);
  };

  return (
    <section className="section narrow">
      <h1>Post a ticket</h1>
      <p className="muted">Be honest and complete in the brief. Hidden work is grounds for dispute. Unknown sealed packages, cash, cards and illegal items are banned.</p>
      <form className="card stack" onSubmit={submit}>
        <label>Ticket name
          <input required value={form.name} onChange={set('name')} placeholder="Bring a bag of clothes from FUTA, Akure to Lagos" />
        </label>
        <label>Brief
          <textarea required rows="5" value={form.brief} onChange={set('brief')} placeholder="What exactly is needed, where pickup and delivery happen, and what success looks like." />
        </label>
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
        {needsContents && (
          <label>Contents declaration, required for item tickets
            <textarea
              required
              rows="3"
              value={form.contentsDeclaration}
              onChange={set('contentsDeclaration')}
              placeholder="Exactly what is inside. The executor may inspect before accepting custody."
            />
          </label>
        )}
        {form.offerAmount > 0 && (
          <div>
            <h3>Fee preview at your offer</h3>
            <FeeTable price={Number(form.offerAmount)} />
          </div>
        )}
        <button className="btn btn-primary btn-large">Publish ticket</button>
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

  const expressInterest = () => {
    if (!me) return go('auth');
    update((next) => {
      next.interests.push({ id: uid('i'), ticketId: ticket.id, executorId: me.id, createdAt: new Date().toISOString() });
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
    const otherId = isCreator ? activeChat.executorId : ticket.creatorId;
    update((next) => {
      next.messages.push({ id: uid('m'), chatId: activeChat.id, senderId: me.id, text: draft.trim(), createdAt: new Date().toISOString() });
      notify(next, otherId, `New message on, ${ticket.name}.`, ticket.id);
    });
    setDraft('');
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
    update((next) => {
      const t = next.tickets.find((x) => x.id === ticket.id);
      t.status = 'delivered';
      t.proofNote = proofNote.trim();
      t.deliveredAt = new Date().toISOString();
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

  const cancelTicket = () => {
    update((next) => {
      next.tickets.find((x) => x.id === ticket.id).status = 'cancelled';
      interests.forEach((i) => notify(next, i.executorId, `Ticket cancelled, ${ticket.name}.`, ticket.id));
    });
    say('Ticket cancelled.');
  };

  return (
    <section className="section">
      <button className="link-button" onClick={() => go('feed')}>Back to tickets</button>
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
            <dl className="detail-list">
              <div><dt>Execution location</dt><dd>{ticket.executionLocation}</dd></div>
              {ticket.destination && <div><dt>Destination</dt><dd>{ticket.destination}</dd></div>}
              <div><dt>Deadline</dt><dd>{ticket.deadline}</dd></div>
              <div><dt>Creator offer</dt><dd>{naira(ticket.offerAmount)}</dd></div>
              {ticket.agreedPrice && <div><dt>Agreed price</dt><dd>{naira(ticket.agreedPrice)}</dd></div>}
              <div><dt>Interested</dt><dd>{interests.length} {interests.length === 1 ? 'person' : 'people'}</dd></div>
              <div>
                <dt>Creator</dt>
                <dd className="person"><Avatar user={creator} size={28} /> {creator?.name} · ★ {creator?.rating} · {tierLabel(creator?.tier)}</dd>
              </div>
              {ticket.acceptedExecutorId && (
                <div>
                  <dt>Accepted executor</dt>
                  <dd className="person">
                    <Avatar user={userById(db, ticket.acceptedExecutorId)} size={28} />
                    {userById(db, ticket.acceptedExecutorId)?.name} · ★ {userById(db, ticket.acceptedExecutorId)?.rating}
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
            <div className="action-row">
              {!isCreator && ticket.status === 'live' && !myInterest && (
                <button className="btn btn-primary" onClick={expressInterest}>I can attend to this</button>
              )}
              {!isCreator && myInterest && !myChat && (
                <span className="notice inline">Interest sent. Only the creator can open a chat, so wait to be chosen.</span>
              )}
              {isCreator && ['live', 'in-discussion'].includes(ticket.status) && (
                <button className="btn btn-ghost" onClick={cancelTicket}>Cancel ticket</button>
              )}
            </div>
          </article>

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
                        <small>{executor?.homeLocation} · ★ {executor?.rating} · {executor?.completed} completed · {tierLabel(executor?.tier)}</small>
                      </span>
                      <button className="btn btn-primary" onClick={() => openChat(interest.executorId)}>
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
                        {m.proposalAmount && m.proposalStatus === 'pending' && m.senderId !== me?.id && activeChat.status === 'open' && !ticket.agreedPrice && (
                          <button className="btn btn-primary" onClick={() => acceptPrice(m)}>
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
                      <form className="chat-form" onSubmit={sendMessage}>
                        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message inside this ticket" />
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
                <label>Delivery code from the receiver
                  <input required value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="4 digit code" inputMode="numeric" />
                </label>
                <button className="btn btn-primary btn-large">Mark delivered</button>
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

          {(isCreator || isAcceptedExecutor) && funded && ticket.status !== 'disputed' && (
            <article className="card">
              <h2>Problem?</h2>
              <form className="stack" onSubmit={openDispute}>
                <label>Dispute reason
                  <textarea required rows="3" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="What went wrong, with facts." />
                </label>
                <button className="btn btn-danger">Open dispute and freeze escrow</button>
              </form>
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
                  <button className="btn btn-primary">Submit rating</button>
                </form>
              )}
              <div className="stack">
                {db.ratings.filter((r) => r.ticketId === ticket.id).map((r) => (
                  <p key={r.id} className="small muted">{userById(db, r.raterId)?.name} rated {r.score} stars. {r.review}</p>
                ))}
              </div>
            </article>
          )}

          <article className="card">
            <h3>Test both sides</h3>
            <p className="muted small">
              Use the Act as switcher in the header. Creator opens chats and funds escrow.
              Executor expresses interest, waits for the chat, then delivers with the code.
            </p>
            <div className="action-row">
              <button className="btn btn-ghost" onClick={() => setCurrentUserId(ticket.creatorId)}>Act as creator</button>
              {interests[0] && (
                <button className="btn btn-ghost" onClick={() => setCurrentUserId(interests[0].executorId)}>Act as interested executor</button>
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

  return (
    <section className="section">
      <div className="profile-head card">
        <Avatar user={me} size={64} />
        <div>
          <h1>{me.name}</h1>
          <p className="muted">{me.email} · {me.homeLocation} · Joined {me.joined}</p>
          <p><strong>{tierLabel(me.tier)}</strong> · ★ {me.rating} · {me.completed} completed tickets</p>
        </div>
        <div className="action-row">
          <button className="btn btn-ghost" onClick={() => { setCurrentUserId(null); go('home'); }}>Sign out</button>
          <button className="btn btn-ghost" onClick={() => { resetDemo(); go('home'); }}>Reset demo</button>
        </div>
      </div>

      <div className="detail-grid">
        <form className="card stack" onSubmit={saveProfile}>
          <h2>Profile</h2>
          <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label>Home location
            <select value={form.homeLocation} onChange={(e) => setForm({ ...form, homeLocation: e.target.value })}>
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Locations you serve, you get notified for tickets there</legend>
            <div className="check-grid">
              {LOCATIONS.map((l) => (
                <label key={l} className="check-label">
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
                <label key={c.id} className="check-label">
                  <input type="checkbox" checked={form.categoriesFollowed.includes(c.id)} onChange={() => toggle('categoriesFollowed', c.id)} />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
          <button className="btn btn-primary">Save profile</button>
        </form>

        <div className="stack">
          <form className="card stack" onSubmit={saveBank}>
            <h2>Payout bank details</h2>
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
            {me.bank?.verified && <div className="notice">Verified for demo payout, {me.bank.bankName} ending {me.bank.accountNumber.slice(-4)}.</div>}
            <button className="btn btn-primary">Verify and save payout account</button>
          </form>

          <article className="card">
            <h2>Verification tiers</h2>
            <ul className="check-list">
              <li>Tier 0, registered. Browse and create tickets.</li>
              <li>Tier 1, payout ready. Bank name matches, execute tickets up to the set limit.</li>
              <li>Tier 2, ID verified. Higher limits and a badge on your profile.</li>
            </ul>
            <p className="muted">You are currently <strong>{tierLabel(me.tier)}</strong>.</p>
          </article>

          <article className="card">
            <h2>Your activity</h2>
            <p className="muted">{myTickets.length} tickets created · {myWork.length} tickets accepted as executor</p>
            <div className="stack">
              {[...myTickets, ...myWork].slice(0, 6).map((t) => (
                <button key={t.id} className="account-row" onClick={() => go('ticket', t.id)}>
                  <span><strong>{t.name}</strong><small>{STATUS_LABELS[t.status]} · {t.executionLocation}</small></span>
                </button>
              ))}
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
      <h1>Wallet and payout history</h1>
      <p className="muted">Demo ledger. In production the payment partner moves the money and MIDUMAN keeps the record.</p>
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
      <div className="section-head">
        <h1>Alerts</h1>
        <button className="link-button" onClick={markAll}>Mark all read</button>
      </div>
      <div className="stack">
        {list.length === 0 && <div className="card empty">No alerts yet.</div>}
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
    <section className="section">
      <h1>Admin</h1>
      <p className="muted">Demo operations view. Dispute decisions move demo money only.</p>
      <div className="stat-grid">
        <div className="card stat"><span>Users</span><strong>{db.users.length}</strong></div>
        <div className="card stat"><span>Tickets</span><strong>{db.tickets.length}</strong></div>
        <div className="card stat"><span>Open disputes</span><strong>{openDisputes.length}</strong></div>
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
                <details>
                  <summary>Chat evidence, {evidence.length} messages</summary>
                  <div className="chat-box small">
                    {evidence.map((m) => (
                      <p key={m.id}><strong>{m.senderId === 'system' ? 'System' : userById(db, m.senderId)?.name}.</strong> {m.text}</p>
                    ))}
                  </div>
                </details>
                <div className="action-row">
                  <button className="btn btn-primary" onClick={() => resolve(d, 'release')}>Release to executor</button>
                  <button className="btn btn-ghost" onClick={() => resolve(d, 'refund')}>Refund creator</button>
                  <button className="btn btn-accent" onClick={() => resolve(d, 'split')}>Split 50, 50</button>
                </div>
              </div>
            );
          })}
        </div>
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
