import { useState, useEffect, useMemo, useRef } from 'react';
import Head from 'next/head';

const FULL_HERITAGE_OF_GOLD_TEXT = `A HERITAGE OF GOLD: UNVEILING THE TREASURE IN OUR YOUTH
By Dr. Peter Ngotho Njoroge
First edition: 2025
ISBN: 978-9914-35-182-8

DEDICATION
To all mentees, families, and leaders committed to walking with the next generation and helping young people discover their purpose.

ACKNOWLEDGMENTS
Grateful thanks to God, family, educators, mentors, and every reader who invests time and care into guiding youth toward a purposeful future.

FOREWORD
A call to see beyond surface challenges in young people and recognize the potential, gifts, and value waiting to be nurtured through intentional mentorship.

INTRODUCTION
Mentorship bridges generational gaps and equips young people with guidance, encouragement, and moral clarity when navigating modern pressures.

CHAPTER ONE: UNDERSTANDING MENTORSHIP: DEFINITION, PURPOSE AND THE CALL
Explores what mentorship means in everyday life, how mentors guide growth across different stages, and the core qualities that shape effective mentors.

CHAPTER TWO: BECOMING A MENTOR: DISCERNING THE CALL AND THE KEY QUALITIES
Looks at how mentorship begins, how mentors and mentees connect in daily life, and the habits and character traits that sustain healthy guidance.

CHAPTER THREE: THE SACRIFICE OF MENTORSHIP
Discusses the time, patience, and personal investment required to mentor well, along with common barriers that get in the way of generosity and service.

CHAPTER FOUR: REWARDS OF MENTORSHIP
Highlights how intentional mentorship strengthens both the mentee's confidence and direction and the mentor's own growth, perspective, and relationships.

CHAPTER FIVE: THE JOURNEY OF MENTORSHIP: FROM FAMILY TO SOCIETY
Traces how guidance expands from family and home life into schools, neighborhoods, workplaces, and wider community spaces.

CHAPTER SIX: SPECIAL MENTORSHIP: ADDRESSING SPECIAL NEEDS
Addresses supporting young people through different family circumstances, emotional challenges, and practical needs with care and wisdom.

CHAPTER SEVEN: DEPTH AND DURATION OF MENTORSHIP
Examines how mentorship varies in closeness and length—from brief encouragement to ongoing, long-term guidance.

CHAPTER EIGHT: COMMUNICATION AND COUNSELING IN MENTORSHIP
Covers practical conversation skills, active listening, boundaries, and supportive dialogue that help young people open up and make sound choices.

CHAPTER NINE: GROUP MENTORSHIP AND DYNAMICS
Explores guiding groups of young people, understanding different personalities, and encouraging healthy community growth.

CHAPTER TEN: THE BOY CHILD DEBATE: EMERGING VOICES IN MENTORSHIP
Reflects on the challenges facing boys and young men today and how families, mentors, and communities can offer balanced support.

CHAPTER ELEVEN: DANGERS TO MENTORSHIP: CAUSES AND COLLAPSE
Identifies warning signs, unhealthy patterns, and environmental pressures that can weaken or derail a mentoring relationship.

CHAPTER TWELVE: SCANDAL IN MENTORSHIP
Focuses on accountability, protecting young people from harm, and avoiding favoritism or misuse of trust.

CHAPTER THIRTEEN: STEPS TOWARDS ABUSE AND WOLVES IN SHEEP'S CLOTHING
Outlines how trust can be manipulated and how leaders and communities can spot red flags early.

CHAPTER FOURTEEN: THE CONSEQUENCES OF SCANDAL AND HOW TO AVOID IT
Examines the lasting impact of broken trust and practical safeguards that protect young people, families, and mentors.

CONCLUSION TO THE BOOK
A closing reflection on leaving a lasting legacy by investing patience, truth, and care into the next generation.

CLOSING PRAYER
A prayer for wisdom, discernment, and grace for mentors and young people alike.

BIBLIOGRAPHY
Reference notes and further reading on mentorship, youth development, and spiritual guidance.`;

const FULL_JOURNEYING_WITH_THE_LIVING_GOD_TEXT = `JOURNEYING WITH THE LIVING GOD: A PERSONAL ENCOUNTER
By Dr. Peter Ngotho Njoroge
First Edition: 2020 | Thika, Kenya

DEDICATION
Dedicated to the author's wife and children for their prayers and moral support, and to the Vincentian Ministries for bringing hope to God's children.`;

const DEFAULT_BOOK_CODES = {
  b1: ['HERITAGE600'],
  b2: ['LIVINGGOD600']
};

const CUSTOMER_PROFILES_KEY = 'luminiousbooks_customer_profiles';

const MAJOR_HEADING_REGEX =
  /^(PART\s+[IVXLC0-9]+|CHAPTER\s+[A-Z0-9]+|SPECIAL\s+DEDICATION|DEDICATION|ACKNOWLEDGEMENT(?:S)?|FOREWORD|PREFACE|INTRODUCTION|SUMMARY\s+OF\s+PART\s+[IVXLC0-9]+|CONCLUSION(?:\s+TO\s+THE\s+BOOK)?|CLOSING\s+PRAYER|PRAYERS\s+FOR\s+GUIDANCE|BIBLIOGRAPHY)\b/i;

const ROMAN_PAGE_ONLY_REGEX = /^(?:[ivxlcdm]{1,8}|\d{1,4})$/i;

function normalizeCustomerKey(email = '') {
  return email.trim().toLowerCase();
}

function isHeadingLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 110) return false;
  if (MAJOR_HEADING_REGEX.test(trimmed)) return true;

  const lettersOnly = trimmed.replace(/[^A-Za-z]/g, '');
  const upperLetters = trimmed.replace(/[^A-Z]/g, '');
  const isAllCapsHeading =
    lettersOnly.length >= 4 &&
    trimmed.length <= 85 &&
    upperLetters.length / lettersOnly.length >= 0.85 &&
    !/[.?!,;]$/.test(trimmed);

  return isAllCapsHeading;
}

function buildStructuredBlocks(rawText) {
  if (!rawText || !rawText.trim()) return [];
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const blocks = [];
  let paraBuffer = [];

  const flushParagraph = () => {
    if (paraBuffer.length === 0) return;
    const joined = paraBuffer.join(' ').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
    paraBuffer = [];
    if (joined) blocks.push({ type: 'paragraph', text: joined });
  };

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) { flushParagraph(); continue; }
    if (ROMAN_PAGE_ONLY_REGEX.test(line)) continue;
    if (isHeadingLine(line)) { flushParagraph(); blocks.push({ type: 'heading', text: line }); continue; }
    const isOrphanFragment = !/[.!?]["”']?$/.test(line) && line.length <= 16 && line.split(/\s+/).length <= 3;
    if (isOrphanFragment) continue;
    paraBuffer.push(line);
  }
  flushParagraph();
  return blocks;
}

function paginateBookText(rawText, charsPerPage = 1450) {
  const blocks = buildStructuredBlocks(rawText);
  if (blocks.length === 0) return [];
  const pages = [];
  let currentBlocks = [];
  let currentLen = 0;

  for (const block of blocks) {
    const blockLen = block.text.length + (block.type === 'heading' ? 110 : 18);
    if (currentLen + blockLen > charsPerPage && currentBlocks.length > 0) {
      pages.push(currentBlocks);
      currentBlocks = [block];
      currentLen = blockLen;
    } else {
      currentBlocks.push(block);
      currentLen += blockLen;
    }
  }
  if (currentBlocks.length > 0) pages.push(currentBlocks);
  return pages;
}

export default function Storefront() {
  const [activeCategory, setActiveCategory] = useState('home');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isMobileScreen, setIsMobileScreen] = useState(false);

  // Customer OTP Sign-In State
  const [customerUser, setCustomerUser] = useState(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [otpStep, setOtpStep] = useState('email');
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [customerEmailInput, setCustomerEmailInput] = useState('');
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpStatus, setOtpStatus] = useState('');
  const [customerLoginError, setCustomerLoginError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const [cart, setCart] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [paying, setPaying] = useState(false);
  const [orderRecorded, setOrderRecorded] = useState(false);
  const [recordedAmount, setRecordedAmount] = useState(0);
  const [mpesaReceiveNumber, setMpesaReceiveNumber] = useState('0712345678');

  const [unlockedBookIds, setUnlockedBookIds] = useState([]);
  const [unlockedSongIds, setUnlockedSongIds] = useState([]);
  const [issuedCodeEntries, setIssuedCodeEntries] = useState([]);
  const [unlockCodeInput, setUnlockCodeInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [bookBookmarks, setBookBookmarks] = useState({});
  const [bookmarkToast, setBookmarkToast] = useState('');
  const [loadedBookTexts, setLoadedBookTexts] = useState({});

  const [selectedBook, setSelectedBook] = useState(null);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [pageFlipAnim, setPageFlipAnim] = useState(false);
  const pageSurfaceRef = useRef(null);
  const [selectedSong, setSelectedSong] = useState(null);

  const defaultBooks = [
    {
      id: 'b1',
      title: 'A HERITAGE OF GOLD',
      author: 'Dr. Peter Ngotho Njoroge',
      price: '600',
      textUrl: '/books/heritage-of-gold.txt',
      summary: 'Unveiling the Treasure in Our Youth. Discover how parents, teachers, mentors, and leaders can recognize and draw out the gold within every young person.',
      fullText: FULL_HERITAGE_OF_GOLD_TEXT
    },
    {
      id: 'b2',
      title: 'JOURNEYING WITH THE LIVING GOD',
      author: 'Dr. Peter Ngotho Njoroge',
      price: '600',
      textUrl: '/books/journeying.txt',
      summary: 'A Personal Encounter. A faith-filled testimonial autobiography and spiritual guide tracing life from childhood through trials to a profound turning point in God’s presence.',
      fullText: FULL_JOURNEYING_WITH_THE_LIVING_GOD_TEXT
    }
  ];

  const defaultSongs = [];

  useEffect(() => {
    const checkViewport = () => setIsMobileScreen(window.innerWidth <= 768);
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const loadCustomerState = (sessionUser) => {
    try {
      const profiles = JSON.parse(localStorage.getItem(CUSTOMER_PROFILES_KEY) || '{}');
      const userKey = sessionUser?.email ? normalizeCustomerKey(sessionUser.email) : '';
      const profile = userKey && profiles[userKey] ? profiles[userKey] : null;

      setUnlockedBookIds(Array.isArray(profile?.unlockedBookIds) ? profile.unlockedBookIds : []);
      setUnlockedSongIds(Array.isArray(profile?.unlockedSongIds) ? profile.unlockedSongIds : []);
      setBookBookmarks(profile?.bookmarks && typeof profile.bookmarks === 'object' ? profile.bookmarks : {});
    } catch {
      setUnlockedBookIds([]);
      setUnlockedSongIds([]);
      setBookBookmarks({});
    }
  };

  const syncCustomerProfile = (nextBooks, nextSongs, nextBookmarks, activeUser = customerUser) => {
    if (!activeUser?.email) return;
    try {
      const key = normalizeCustomerKey(activeUser.email);
      const profiles = JSON.parse(localStorage.getItem(CUSTOMER_PROFILES_KEY) || '{}');
      profiles[key] = {
        name: activeUser.name,
        email: activeUser.email,
        unlockedBookIds: nextBooks,
        unlockedSongIds: nextSongs,
        bookmarks: nextBookmarks,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(CUSTOMER_PROFILES_KEY, JSON.stringify(profiles));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const localBooks = JSON.parse(localStorage.getItem('luminiousbooks_local_catalog') || '[]');
        setBooks(localBooks.length > 0 ? [...localBooks, ...defaultBooks] : defaultBooks);

        const savedPhone = localStorage.getItem('luminiousbooks_mpesa_phone');
        if (savedPhone) setMpesaReceiveNumber(savedPhone);

        const savedEntries = JSON.parse(localStorage.getItem('luminiousbooks_issued_code_entries') || '[]');
        setIssuedCodeEntries(Array.isArray(savedEntries) ? savedEntries : []);

        const res = await fetch('/api/customer/session');
        if (res.ok) {
          const data = await res.json();
          if (data?.authenticated && data.customer) {
            setCustomerUser(data.customer);
            loadCustomerState(data.customer);
          }
        }
      } catch (e) {
        setBooks(defaultBooks);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setCustomerLoginError('');
    setOtpStatus('');
    setOtpLoading(true);
    try {
      const res = await fetch('/api/customer/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: customerEmailInput, name: customerNameInput })
      });
      const data = await res.json();
      if (!res.ok) {
        setCustomerLoginError(data.error || 'Could not send verification code.');
        return;
      }
      setOtpStep('code');
      setOtpStatus(
        data.devCode
          ? `Dev mode code: ${data.devCode}`
          : 'We sent a 6-digit verification code to your email.'
      );
    } catch {
      setCustomerLoginError('Network error while sending code.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setCustomerLoginError('');
    setOtpLoading(true);
    try {
      const res = await fetch('/api/customer/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: customerEmailInput, code: otpCodeInput })
      });
      const data = await res.json();
      if (!res.ok) {
        setCustomerLoginError(data.error || 'Invalid code.');
        return;
      }
      setCustomerUser(data.customer);
      loadCustomerState(data.customer);
      setLoginModalOpen(false);
      setOtpStep('email');
      setOtpCodeInput('');
      setOtpStatus('');
    } catch {
      setCustomerLoginError('Network error while verifying code.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleCustomerLogout = async () => {
    await fetch('/api/customer/session', { method: 'DELETE' }).catch(() => {});
    setCustomerUser(null);
    setUnlockedBookIds([]);
    setUnlockedSongIds([]);
    setBookBookmarks({});
  };

  const bookPages = useMemo(() => {
    if (!selectedBook) return [];
    const budget = isMobileScreen ? 880 : 1450;
    const sourceText = loadedBookTexts[selectedBook.id] || selectedBook.fullText || selectedBook.summary || '';
    return paginateBookText(sourceText, budget);
  }, [selectedBook, loadedBookTexts, isMobileScreen]);

  const isBookUnlocked = (bookId) => Boolean(customerUser) && unlockedBookIds.includes(bookId);
  const isSongUnlocked = (songId) => Boolean(customerUser) && unlockedSongIds.includes(songId);

  const openBookReader = async (book) => {
    setSelectedBook(book);
    setCurrentPageIndex(0);
    setBookmarkToast('');
    setUnlockCodeInput('');
    setUnlockError('');
    if (pageSurfaceRef.current) pageSurfaceRef.current.scrollTop = 0;

    if (isBookUnlocked(book.id) && book.textUrl && !loadedBookTexts[book.id]) {
      try {
        const res = await fetch(book.textUrl);
        if (res.ok) {
          const text = await res.text();
          if (text && text.trim()) setLoadedBookTexts((prev) => ({ ...prev, [book.id]: text }));
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleUnlockBookWithCode = (e) => {
    e.preventDefault();
    if (!selectedBook) return;
    if (!customerUser) {
      setLoginModalOpen(true);
      setCustomerLoginError('Sign in with your email first so your unlocked book stays tied to your account.');
      return;
    }
    const enteredCode = unlockCodeInput.trim().toUpperCase();
    const generatedForBook = issuedCodeEntries.filter((entry) => entry.bookId === selectedBook.id).map((entry) => entry.code);
    const validCodes = [...(DEFAULT_BOOK_CODES[selectedBook.id] || []), ...generatedForBook].map((c) => String(c).trim().toUpperCase());

    if (!enteredCode || !validCodes.includes(enteredCode)) {
      setUnlockError('Invalid unlock code. Send full payment first to get your code.');
      return;
    }
    const updated = Array.from(new Set([...unlockedBookIds, selectedBook.id]));
    setUnlockedBookIds(updated);
    setUnlockError('');
    setUnlockCodeInput('');
    syncCustomerProfile(updated, unlockedSongIds, bookBookmarks);
  };

  const flipToPage = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= bookPages.length) return;
    setPageFlipAnim(true);
    setTimeout(() => {
      setCurrentPageIndex(nextIdx);
      if (pageSurfaceRef.current) pageSurfaceRef.current.scrollTop = 0;
      setPageFlipAnim(false);
    }, 120);
  };

  const saveBookmarkForCurrentPage = () => {
    if (!selectedBook || bookPages.length === 0 || !customerUser) return;
    const clampedIdx = Math.min(Math.max(currentPageIndex, 0), bookPages.length - 1);
    const updatedBookmarks = { ...bookBookmarks, [selectedBook.id]: clampedIdx };
    setBookBookmarks(updatedBookmarks);
    syncCustomerProfile(unlockedBookIds, unlockedSongIds, updatedBookmarks);
    setBookmarkToast(`Saved p.${clampedIdx + 1}`);
    setTimeout(() => setBookmarkToast(''), 1800);
  };

  const clearBookmarkForBook = () => {
    if (!selectedBook || !customerUser) return;
    const updatedBookmarks = { ...bookBookmarks };
    delete updatedBookmarks[selectedBook.id];
    setBookBookmarks(updatedBookmarks);
    syncCustomerProfile(unlockedBookIds, unlockedSongIds, updatedBookmarks);
    setBookmarkToast('Bookmark removed');
    setTimeout(() => setBookmarkToast(''), 1800);
  };

  const savedBookmarkPageIndex = useMemo(() => {
    if (!selectedBook || bookPages.length === 0 || !customerUser) return null;
    const rawIdx = bookBookmarks[selectedBook.id];
    if (typeof rawIdx !== 'number' || Number.isNaN(rawIdx)) return null;
    return Math.min(Math.max(rawIdx, 0), bookPages.length - 1);
  }, [selectedBook, bookBookmarks, bookPages.length, customerUser]);

  useEffect(() => {
    if (!selectedBook) return;
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') flipToPage(currentPageIndex + 1);
      if (e.key === 'ArrowLeft') flipToPage(currentPageIndex - 1);
      if (e.key === 'Escape') setSelectedBook(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBook, currentPageIndex, bookPages.length]);

  const addToCart = (item) => setCart([...cart, { ...item, cartId: Date.now() + Math.random() }]);
  const removeFromCart = (cartId) => setCart(cart.filter((item) => item.cartId !== cartId));
  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price), 0);

  const handleMpesaCheckout = (e) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 9) {
      alert('Please enter a valid M-Pesa phone number (e.g. 0712345678)');
      return;
    }
    const amountDue = cartTotal;
    setPaying(true);

    setTimeout(() => {
      setPaying(false);
      setRecordedAmount(amountDue);
      setOrderRecorded(true);
      try {
        const savedSales = localStorage.getItem('luminiousbooks_sales');
        const salesData = savedSales ? JSON.parse(savedSales) : { totalSold: 0, totalRevenue: 0, salesList: [] };
        const newSalesList = cart.map((item) => ({
          id: Date.now() + Math.random(),
          title: item.title,
          price: item.price,
          phone: phoneNumber,
          customerEmail: customerUser?.email || 'Guest',
          status: 'awaiting_mpesa_payment',
          date: new Date().toLocaleDateString()
        }));
        localStorage.setItem(
          'luminiousbooks_sales',
          JSON.stringify({ totalSold: salesData.totalSold, totalRevenue: salesData.totalRevenue, salesList: [...newSalesList, ...salesData.salesList] })
        );
      } catch (err) {
        console.error(err);
      }
      setCart([]);
    }, 1000);
  };

  const closeModal = () => {
    setCheckoutOpen(false);
    setOrderRecorded(false);
    setRecordedAmount(0);
    setPhoneNumber('');
  };

  let localSongs = [];
  try { localSongs = JSON.parse(localStorage.getItem('luminiousmusic_local_catalog') || '[]'); } catch { localSongs = []; }
  const allSongs = localSongs.length > 0 ? [...localSongs, ...defaultSongs] : defaultSongs;

  const renderBookPageBlocks = (blocks) =>
    blocks.map((block, idx) => {
      if (block.type === 'heading') {
        const isChapter = /^CHAPTER\b/i.test(block.text.trim());
        return (
          <div key={idx} style={{ background: isChapter ? 'linear-gradient(120deg, rgba(180, 83, 9, 0.2), rgba(217, 119, 6, 0.08), rgba(253, 250, 242, 0))' : 'linear-gradient(90deg, rgba(146, 64, 14, 0.14), rgba(146, 64, 14, 0.02))', borderLeft: '5px solid #b45309', borderBottom: '1px solid rgba(180, 83, 9, 0.22)', padding: '0.85rem 1.2rem', borderRadius: '0 12px 12px 0', marginTop: idx === 0 ? '0.1rem' : '1.15rem', marginBottom: '0.95rem' }}>
            <div style={{ fontSize: '0.7rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: '#92400e', fontWeight: 700, marginBottom: '0.25rem' }}>{isChapter ? '✦ Chapter Section ✦' : '✦ Luminous Edition ✦'}</div>
            <h4 style={{ margin: 0, fontFamily: 'Georgia, "Times New Roman", serif', fontSize: isChapter ? '1.52rem' : '1.34rem', fontWeight: 700, lineHeight: 1.28, color: '#1c1917' }}>{block.text}</h4>
          </div>
        );
      }
      return <p key={idx} style={{ margin: '0 0 0.85rem 0', fontFamily: 'Georgia, "Times New Roman", serif', fontSize: '1.08rem', lineHeight: 1.72, color: '#292524' }}>{block.text}</p>;
    });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100vw', backgroundColor: '#090d16', color: '#f8fafc', fontFamily: 'Segoe UI, sans-serif', margin: 0, padding: 0, overflowX: 'hidden' }}>
      <Head>
        <title>Luminous Songs & Bookstore - Dr. Peter Ngotho Njoroge</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>

      <style jsx global>{`
        *, *::before, *::after { box-sizing: border-box; }
        html, body { margin: 0 !important; padding: 0 !important; background-color: #090d16 !important; color: #f8fafc; overflow-x: hidden; }
        .desktop-sidebar { display: flex; }
        .mobile-header { display: none; }
        .main-content { margin-left: 70px; padding: 2rem 1.5rem; }
        .fullscreen-reader-shell { position: fixed; inset: 0; width: 100vw; height: 100dvh; z-index: 1100; background: linear-gradient(160deg, #1b150c 0%, #0f172a 55%, #17120a 100%); display: flex; flex-direction: column; padding: 0.4rem 0.5rem; overflow: hidden; }
        .book-page-surface { flex: 1; min-height: 0; width: 100%; background: #fdfaf2; color: #292524; border-radius: 12px; padding: 1.25rem 2.1rem; overflow-y: auto; transition: transform 0.12s ease, opacity 0.12s ease; }
        .book-page-flipping { opacity: 0.25; transform: translateX(8px); }
        @media (max-width: 768px) {
          .desktop-sidebar { display: none !important; }
          .mobile-header { display: flex !important; }
          .main-content { margin-left: 0 !important; padding: 1.5rem 1rem !important; }
          .book-page-surface { padding: 0.95rem 0.9rem; border-radius: 10px; }
        }
      `}</style>

      <header className="mobile-header" style={{ position: 'sticky', top: 0, zIndex: 100, backgroundColor: '#0f172a', borderBottom: '1px solid #1e293b', padding: '0.75rem 1rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: '#38bdf8' }}>📖 Dr. Ngotho</div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button onClick={() => setActiveCategory('home')} style={{ padding: '0.5rem 0.65rem', borderRadius: '8px', border: 'none', backgroundColor: activeCategory === 'home' ? '#2563eb' : '#1e293b', color: '#fff' }}>🏠</button>
          <button onClick={() => setActiveCategory('books')} style={{ padding: '0.5rem 0.65rem', borderRadius: '8px', border: 'none', backgroundColor: activeCategory === 'books' ? '#2563eb' : '#1e293b', color: '#fff' }}>📖</button>
          <button onClick={() => setActiveCategory('music')} style={{ padding: '0.5rem 0.65rem', borderRadius: '8px', border: 'none', backgroundColor: activeCategory === 'music' ? '#2563eb' : '#1e293b', color: '#fff' }}>🎛️</button>
          <button onClick={() => setLoginModalOpen(true)} style={{ padding: '0.5rem 0.65rem', borderRadius: '8px', border: 'none', backgroundColor: customerUser ? '#059669' : '#1e293b', color: '#fff' }}>👤</button>
          <button onClick={() => setActiveCategory('cart')} style={{ padding: '0.5rem 0.65rem', borderRadius: '8px', border: 'none', backgroundColor: activeCategory === 'cart' ? '#2563eb' : '#1e293b', color: '#fff' }}>🛒</button>
        </div>
      </header>

      <aside className="desktop-sidebar" style={{ width: '70px', backgroundColor: '#0f172a', borderRight: '1px solid #1e293b', padding: '1.5rem 0', flexDirection: 'column', alignItems: 'center', gap: '1rem', position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100 }}>
        <div style={{ fontSize: '1.4rem', marginBottom: '1rem' }}>📖</div>
        <button onClick={() => setActiveCategory('home')} style={{ width: '50px', height: '50px', borderRadius: '12px', border: 'none', backgroundColor: activeCategory === 'home' ? '#2563eb' : 'transparent', color: '#fff', fontSize: '1.4rem', cursor: 'pointer' }}>🏠</button>
        <button onClick={() => setActiveCategory('books')} style={{ width: '50px', height: '50px', borderRadius: '12px', border: 'none', backgroundColor: activeCategory === 'books' ? '#2563eb' : 'transparent', color: '#fff', fontSize: '1.4rem', cursor: 'pointer' }}>📖</button>
        <button onClick={() => setActiveCategory('music')} style={{ width: '50px', height: '50px', borderRadius: '12px', border: 'none', backgroundColor: activeCategory === 'music' ? '#2563eb' : 'transparent', color: '#fff', fontSize: '1.4rem', cursor: 'pointer' }}>🎛️</button>
        <button onClick={() => setLoginModalOpen(true)} style={{ width: '50px', height: '50px', borderRadius: '12px', border: 'none', backgroundColor: customerUser ? '#059669' : 'transparent', color: '#fff', fontSize: '1.4rem', cursor: 'pointer' }}>👤</button>
        <button onClick={() => setActiveCategory('cart')} style={{ width: '50px', height: '50px', borderRadius: '12px', border: 'none', backgroundColor: activeCategory === 'cart' ? '#2563eb' : 'transparent', color: '#fff', fontSize: '1.4rem', cursor: 'pointer' }}>🛒</button>
      </aside>

      <main className="main-content" style={{ flex: 1, paddingBottom: '6rem' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto 1.25rem auto', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {customerUser ? (
            <>
              <span style={{ fontSize: '0.85rem', color: '#cbd5e1', backgroundColor: '#1e293b', border: '1px solid #334155', padding: '0.4rem 0.75rem', borderRadius: '999px' }}>
                👤 <strong style={{ color: '#34d399' }}>{customerUser.name}</strong> ({customerUser.email})
              </span>
              <button onClick={handleCustomerLogout} style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: '8px', padding: '0.4rem 0.75rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                Sign Out
              </button>
            </>
          ) : (
            <button onClick={() => setLoginModalOpen(true)} style={{ backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', padding: '0.48rem 0.9rem', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>
              👤 Reader Sign In (OTP)
            </button>
          )}
        </div>

        {activeCategory === 'home' && (
          <div style={{ maxWidth: '900px', margin: '0 auto' }}>
            <div style={{ background: 'linear-gradient(135deg, #1e293b, #0f172a, #1e1b4b)', border: '1px solid #334155', borderRadius: '24px', padding: '3.5rem 2rem', textAlign: 'center', marginBottom: '2.5rem' }}>
              <span style={{ fontSize: '4rem' }}>🕊️</span>
              <h1 style={{ fontSize: '2.8rem', margin: '1rem 0 0.5rem 0', fontWeight: '800' }}>Luminous Songs & Bookstore</h1>
              <p style={{ color: '#38bdf8', fontSize: '1.3rem', fontWeight: '600', margin: 0 }}>Extraordinary Literature & Compositions by Dr. Peter Ngotho Njoroge</p>
            </div>
            <div style={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '20px', padding: '2.5rem' }}>
              <h2 style={{ fontSize: '2rem', marginBottom: '1.25rem' }}>📖 Meet the Author & Composer</h2>
              <p style={{ color: '#e2e8f0', lineHeight: 1.9 }}>
                Welcome to Luminous Songs & Bookstore by <strong>Dr. Peter Ngotho Njoroge</strong>. Browse books, preview audio tracks, sign in with a one-time email code, and unlock full chapters after purchase.
              </p>
            </div>
          </div>
        )}

        {activeCategory === 'books' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.5rem' }}>
              {!loading && books.map((book) => {
                const unlocked = isBookUnlocked(book.id);
                return (
                  <div key={book.id} style={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ height: '140px', background: 'linear-gradient(135deg, #334155, #0f172a)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3.5rem', marginBottom: '1rem' }}>📖</div>
                      <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem' }}>{book.title}</h3>
                      <p style={{ color: '#38bdf8', margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>By {book.author}</p>
                      <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.5 }}>{book.summary}</p>
                    </div>
                    <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '1rem', borderTop: '1px solid #334155' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 'bold', color: unlocked ? '#38bdf8' : '#34d399' }}>{unlocked ? '🔓 Unlocked' : `🔒 KES ${book.price}`}</span>
                        <button onClick={() => openBookReader(book)} style={{ backgroundColor: unlocked ? '#059669' : '#334155', color: '#fff', padding: '0.5rem 0.85rem', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>{unlocked ? '📖 Read Full Book' : '🔒 Locked — Preview'}</button>
                      </div>
                      {!unlocked && (
                        <button onClick={() => addToCart(book)} style={{ backgroundColor: '#2563eb', color: '#fff', padding: '0.65rem 1rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>+ Buy Full Book (KES {book.price})</button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeCategory === 'music' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            {allSongs.length === 0 ? (
              <div style={{ backgroundColor: '#1e293b', padding: '2.5rem', borderRadius: '16px', textAlign: 'center', border: '1px solid #334155' }}>No songs available right now.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.5rem' }}>
                {allSongs.map((track) => (
                  <div key={track.id} style={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '16px', padding: '1.5rem' }}>
                    <h3>{track.title}</h3>
                    <button onClick={() => setSelectedSong(track)} style={{ backgroundColor: '#059669', color: '#fff', padding: '0.5rem 0.85rem', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>🎧 Preview</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeCategory === 'cart' && (
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <h2>🛒 Your Shopping Cart</h2>
            {cart.length === 0 ? (
              <div style={{ backgroundColor: '#1e293b', padding: '2.5rem', borderRadius: '16px', textAlign: 'center' }}>Your cart is empty.</div>
            ) : (
              <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '1.25rem' }}>
                {cart.map((item) => (
                  <div key={item.cartId} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #334155' }}>
                    <span>{item.title}</span>
                    <div>
                      <strong style={{ color: '#34d399', marginRight: '0.75rem' }}>KES {item.price}</strong>
                      <button onClick={() => removeFromCart(item.cartId)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>🗑️</button>
                    </div>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '1rem', fontWeight: 'bold' }}>
                  <span>Total:</span>
                  <span style={{ color: '#34d399' }}>KES {cartTotal}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* EMAIL OTP LOGIN MODAL */}
      {loginModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '20px', padding: '1.75rem', width: '100%', maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0 }}>👤 Reader Sign In</h3>
              <button onClick={() => { setLoginModalOpen(false); setCustomerLoginError(''); }} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.5rem', cursor: 'pointer' }}>&times;</button>
            </div>

            {otpStep === 'email' ? (
              <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <input type="text" placeholder="Your name (optional)" value={customerNameInput} onChange={(e) => setCustomerNameInput(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #475569', backgroundColor: '#0f172a', color: '#fff' }} />
                <input type="email" required placeholder="you@example.com" value={customerEmailInput} onChange={(e) => setCustomerEmailInput(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #475569', backgroundColor: '#0f172a', color: '#fff' }} />
                {customerLoginError && <p style={{ margin: 0, color: '#fca5a5', fontSize: '0.85rem' }}>{customerLoginError}</p>}
                <button type="submit" disabled={otpLoading} style={{ width: '100%', padding: '0.85rem', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>{otpLoading ? 'Sending...' : 'Send 6-Digit Code'}</button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {otpStatus && <p style={{ margin: 0, color: '#34d399', fontSize: '0.85rem' }}>{otpStatus}</p>}
                <input type="text" required maxLength={6} placeholder="Enter 6-digit code" value={otpCodeInput} onChange={(e) => setOtpCodeInput(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #475569', backgroundColor: '#0f172a', color: '#fff', letterSpacing: '0.2em' }} />
                {customerLoginError && <p style={{ margin: 0, color: '#fca5a5', fontSize: '0.85rem' }}>{customerLoginError}</p>}
                <button type="submit" disabled={otpLoading} style={{ width: '100%', padding: '0.85rem', backgroundColor: '#059669', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>{otpLoading ? 'Verifying...' : 'Verify & Sign In'}</button>
                <button type="button" onClick={() => setOtpStep('email')} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.85rem' }}>Change email</button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* READER MODAL */}
      {selectedBook && (
        <div className="fullscreen-reader-shell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <h3 style={{ margin: 0, color: '#fef3c7', fontSize: '1.05rem' }}>{selectedBook.title}</h3>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              {isBookUnlocked(selectedBook.id) && (
                <>
                  <button type="button" onClick={saveBookmarkForCurrentPage} style={{ backgroundColor: '#1e293b', color: '#fef3c7', border: '1px solid rgba(217,172,74,0.45)', borderRadius: '8px', padding: '0.35rem 0.6rem', fontSize: '0.78rem', cursor: 'pointer' }}>{bookmarkToast || `🔖 p.${currentPageIndex + 1}`}</button>
                  {savedBookmarkPageIndex !== null && (
                    <>
                      <button type="button" onClick={() => flipToPage(savedBookmarkPageIndex)} style={{ backgroundColor: 'rgba(217,119,6,0.2)', color: '#fde68a', border: '1px solid rgba(217,172,74,0.45)', borderRadius: '8px', padding: '0.35rem 0.6rem', fontSize: '0.78rem', cursor: 'pointer' }}>Go p.{savedBookmarkPageIndex + 1}</button>
                      <button type="button" onClick={clearBookmarkForBook} style={{ backgroundColor: '#1e293b', color: '#fca5a5', border: '1px solid rgba(248,113,113,0.4)', borderRadius: '8px', padding: '0.35rem 0.5rem', fontSize: '0.78rem', cursor: 'pointer' }}>✕</button>
                    </>
                  )}
                </>
              )}
              <button onClick={() => setSelectedBook(null)} style={{ backgroundColor: '#334155', color: '#fff', border: 'none', borderRadius: '8px', padding: '0.35rem 0.75rem', cursor: 'pointer' }}>✕ Close</button>
            </div>
          </div>

          {!isBookUnlocked(selectedBook.id) ? (
            <div style={{ flex: 1, maxWidth: '680px', margin: 'auto', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '1.25rem' }}>
              <div style={{ backgroundColor: '#0f172a', padding: '1.5rem', borderRadius: '14px', border: '1px solid #334155' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#38bdf8' }}>🔒 Full Book Locked — Summary Only</h4>
                <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.8 }}>{selectedBook.summary}</p>
              </div>
              <form onSubmit={handleUnlockBookWithCode} style={{ backgroundColor: '#0f172a', padding: '1.5rem', borderRadius: '14px', border: '1px dashed #fbbf24', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input type="text" placeholder="Enter unlock code" value={unlockCodeInput} onChange={(e) => setUnlockCodeInput(e.target.value)} style={{ flex: 1, minWidth: '180px', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #475569', backgroundColor: '#090d16', color: '#fff' }} />
                  <button type="submit" style={{ backgroundColor: '#2563eb', color: '#fff', border: 'none', padding: '0.65rem 1.1rem', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Unlock Book</button>
                </div>
                {unlockError && <p style={{ margin: 0, color: '#fca5a5', fontSize: '0.85rem' }}>{unlockError}</p>}
              </form>
            </div>
          ) : (
            <>
              <div ref={pageSurfaceRef} className={`book-page-surface ${pageFlipAnim ? 'book-page-flipping' : ''}`}>
                <div>{renderBookPageBlocks(bookPages[currentPageIndex] || [])}</div>
                <div style={{ textAlign: 'center', fontSize: '0.84rem', color: '#78350f', marginTop: '0.75rem' }}>— Page {currentPageIndex + 1} of {bookPages.length} —</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem' }}>
                <button type="button" onClick={() => flipToPage(currentPageIndex - 1)} disabled={currentPageIndex === 0} style={{ background: 'none', border: 'none', color: '#fbbf24', fontSize: '1.7rem', cursor: 'pointer' }}>←</button>
                <button type="button" onClick={() => flipToPage(currentPageIndex + 1)} disabled={currentPageIndex >= bookPages.length - 1} style={{ background: 'none', border: 'none', color: '#fbbf24', fontSize: '1.7rem', cursor: 'pointer' }}>→</button>
              </div>
            </>
          )}
        </div>
      )}

      {selectedSong && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '20px', padding: '2rem', width: '100%', maxWidth: '460px' }}>
            <h3 style={{ marginTop: 0 }}>{selectedSong.title}</h3>
            <p style={{ color: '#cbd5e1' }}>{selectedSong.description}</p>
            <button onClick={() => setSelectedSong(null)} style={{ padding: '0.7rem 1.2rem', backgroundColor: '#334155', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Close</button>
          </div>
        </div>
      )}

      {cart.length > 0 && (
        <button onClick={() => setCheckoutOpen(true)} style={{ position: 'fixed', bottom: '20px', right: '20px', backgroundColor: '#059669', color: '#fff', padding: '0.85rem 1.5rem', borderRadius: '50px', border: 'none', fontWeight: 'bold', cursor: 'pointer', zIndex: 900 }}>
          Checkout via M-Pesa (KES {cartTotal}) 💳
        </button>
      )}

      {checkoutOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '1rem' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '20px', padding: '1.75rem', width: '100%', maxWidth: '420px' }}>
            {!orderRecorded ? (
              <form onSubmit={handleMpesaCheckout}>
                <h3 style={{ marginTop: 0 }}>📲 M-Pesa Payment (KES {cartTotal})</h3>
                <p style={{ color: '#38bdf8', fontWeight: 'bold' }}>Send to: {mpesaReceiveNumber}</p>
                <input type="tel" placeholder="0712345678" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #475569', backgroundColor: '#0f172a', color: '#fff', marginBottom: '1rem' }} />
                <button type="submit" disabled={paying} style={{ width: '100%', padding: '0.85rem', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>{paying ? 'Recording...' : `Record KES ${cartTotal} Order`}</button>
              </form>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <h3>🔒 Awaiting Full Payment</h3>
                <p style={{ color: '#cbd5e1' }}>Send <strong>KES {recordedAmount}</strong> to <strong>{mpesaReceiveNumber}</strong>, then sign in and enter your unlock code.</p>
                <button onClick={closeModal} style={{ padding: '0.75rem 1.5rem', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Done</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
