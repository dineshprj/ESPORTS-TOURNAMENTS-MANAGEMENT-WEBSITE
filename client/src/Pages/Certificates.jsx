import React, { useState, useEffect, useContext, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';

// ── Canvas Certificate Generator ─────────────────────────────────────────────
const generateCertificateImage = (cert, username) => {
  return new Promise((resolve) => {
    const W = 1400;
    const H = 900;
    const canvas = document.createElement('canvas');
    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // ── Background ────────────────────────────────────────────────────────────
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0,   '#0a0005');
    bgGrad.addColorStop(0.4, '#0d0208');
    bgGrad.addColorStop(1,   '#050010');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // ── Radial glow centre ────────────────────────────────────────────────────
    const glow = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 520);
    glow.addColorStop(0,   'rgba(212,175,55,0.12)');
    glow.addColorStop(0.5, 'rgba(249,115,22,0.06)');
    glow.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // ── Grid dots ─────────────────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(212,175,55,0.07)';
    const step = 45;
    for (let x = 0; x < W; x += step) {
      for (let y = 0; y < H; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── Outer border ─────────────────────────────────────────────────────────
    const drawBorder = (inset, lineW, alpha) => {
      ctx.strokeStyle = `rgba(212,175,55,${alpha})`;
      ctx.lineWidth   = lineW;
      ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
    };
    drawBorder(14,  1,   0.25);
    drawBorder(24,  3,   0.9);
    drawBorder(34,  1,   0.25);

    // ── Corner ornaments ──────────────────────────────────────────────────────
    const corner = (x, y, dirX, dirY) => {
      const len = 60;
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth   = 4;
      ctx.beginPath();
      ctx.moveTo(x, y + dirY * len);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dirX * len, y);
      ctx.stroke();
      // inner thin
      ctx.strokeStyle = 'rgba(212,175,55,0.4)';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(x + dirX * 10, y + dirY * len - dirY * 10);
      ctx.lineTo(x + dirX * 10, y + dirY * 10);
      ctx.lineTo(x + dirX * len - dirX * 10, y + dirY * 10);
      ctx.stroke();
    };
    const pad = 24;
    corner(pad, pad,       1,  1);
    corner(W - pad, pad,  -1,  1);
    corner(pad, H - pad,   1, -1);
    corner(W - pad, H - pad, -1, -1);

    // ── Top horizontal divider line ───────────────────────────────────────────
    const lineY = 130;
    const linGrad = ctx.createLinearGradient(60, 0, W - 60, 0);
    linGrad.addColorStop(0,   'rgba(212,175,55,0)');
    linGrad.addColorStop(0.3, 'rgba(212,175,55,0.8)');
    linGrad.addColorStop(0.7, 'rgba(212,175,55,0.8)');
    linGrad.addColorStop(1,   'rgba(212,175,55,0)');
    ctx.strokeStyle = linGrad;
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(60, lineY);
    ctx.lineTo(W - 60, lineY);
    ctx.stroke();

    // ── HEADER: issued by ─────────────────────────────────────────────────────
    ctx.textAlign    = 'center';
    ctx.fillStyle    = '#D4AF37';
    ctx.font         = 'bold 13px "Arial"';
    ctx.letterSpacing = '0.35em';
    ctx.fillText('FREE FIRE MAX  ·  OFFICIAL ESPORTS PLATFORM', W / 2, 72);
    ctx.letterSpacing = '0em';

    // ── CERTIFICATE OF title ─────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(212,175,55,0.5)';
    ctx.font      = 'italic 22px Georgia, serif';
    ctx.fillText('Certificate of', W / 2, 175);

    // Large gradient title
    const titleGrad = ctx.createLinearGradient(W / 2 - 280, 0, W / 2 + 280, 0);
    titleGrad.addColorStop(0,   '#FCEABB');
    titleGrad.addColorStop(0.4, '#FFF');
    titleGrad.addColorStop(0.7, '#FCEABB');
    titleGrad.addColorStop(1,   '#D4AF37');
    ctx.fillStyle = titleGrad;
    ctx.font      = 'bold 82px Georgia, serif';
    ctx.fillText('EXCELLENCE', W / 2, 260);

    // ── Diamond divider ───────────────────────────────────────────────────────
    const drawDiamondLine = (yPos) => {
      const dGrad = ctx.createLinearGradient(150, 0, W - 150, 0);
      dGrad.addColorStop(0,   'rgba(212,175,55,0)');
      dGrad.addColorStop(0.5, 'rgba(212,175,55,0.6)');
      dGrad.addColorStop(1,   'rgba(212,175,55,0)');
      ctx.strokeStyle = dGrad;
      ctx.lineWidth   = 1;
      ctx.beginPath(); ctx.moveTo(150, yPos); ctx.lineTo(W / 2 - 16, yPos); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W / 2 + 16, yPos); ctx.lineTo(W - 150, yPos); ctx.stroke();
      // diamond
      ctx.fillStyle = '#D4AF37';
      ctx.save();
      ctx.translate(W / 2, yPos);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    };
    drawDiamondLine(296);

    // ── "This is awarded to" ──────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(200,200,200,0.8)';
    ctx.font      = 'italic 20px Georgia, serif';
    ctx.fillText('This certificate is proudly awarded to', W / 2, 345);

    // ── Player name ───────────────────────────────────────────────────────────
    // Glow shadow
    ctx.shadowColor   = 'rgba(212,175,55,0.5)';
    ctx.shadowBlur    = 30;
    const nameGrad = ctx.createLinearGradient(W / 2 - 300, 0, W / 2 + 300, 0);
    nameGrad.addColorStop(0, '#FFF');
    nameGrad.addColorStop(1, '#FCEABB');
    ctx.fillStyle = nameGrad;
    
    // Dynamic Font Shrinking for long names
    let nameSize = 68;
    const displayName = (username || 'Player').toUpperCase();
    ctx.font = `bold ${nameSize}px Arial`;
    while(ctx.measureText(displayName).width > 800 && nameSize > 30) {
      nameSize -= 2;
      ctx.font = `bold ${nameSize}px Arial`;
    }
    ctx.fillText(displayName, W / 2, 425);
    ctx.shadowBlur = 0;

    // underline
    const nameW = ctx.measureText(displayName).width;
    const ulGrad = ctx.createLinearGradient(W / 2 - nameW / 2, 0, W / 2 + nameW / 2, 0);
    ulGrad.addColorStop(0, 'rgba(212,175,55,0)');
    ulGrad.addColorStop(0.5, 'rgba(212,175,55,0.8)');
    ulGrad.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.strokeStyle = ulGrad;
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - nameW / 2, 438);
    ctx.lineTo(W / 2 + nameW / 2, 438);
    ctx.stroke();

    // ── "for outstanding performance" ────────────────────────────────────────
    ctx.fillStyle = 'rgba(200,200,200,0.75)';
    ctx.font      = 'italic 18px Georgia, serif';
    ctx.fillText('for outstanding performance and competitive excellence in', W / 2, 480);

    // ── Tournament Name ───────────────────────────────────────────────────────
    ctx.fillStyle = '#FCEABB';
    let tourneySize = 32;
    const tourneyName = `"${cert.tournament}"`;
    ctx.font = `bold ${tourneySize}px Arial`;
    while(ctx.measureText(tourneyName).width > 900 && tourneySize > 18) {
      tourneySize -= 1;
      ctx.font = `bold ${tourneySize}px Arial`;
    }
    ctx.shadowColor = 'rgba(252,234,187,0.3)';
    ctx.shadowBlur  = 20;
    ctx.fillText(tourneyName, W / 2, 525);
    ctx.shadowBlur  = 0;

    // ── Game Mode ─────────────────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(212,175,55,0.7)';
    ctx.font      = 'bold 14px Arial';
    ctx.letterSpacing = '0.25em';
    ctx.fillText(`FREE FIRE MAX  ·  ${(cert.game || 'Tournament').toUpperCase()}`, W / 2, 560);
    ctx.letterSpacing = '0em';

    // ── Bottom divider ────────────────────────────────────────────────────────
    drawDiamondLine(592);

    // ── Rank badge (centre bottom) ────────────────────────────────────────────
    const rankText = (cert.rank || 'Participant').toUpperCase();
    const rbW = 260; const rbH = 70; const rbX = W / 2 - rbW / 2; const rbY = 610;
    // background box
    const rbGrad = ctx.createLinearGradient(rbX, rbY, rbX + rbW, rbY + rbH);
    rbGrad.addColorStop(0, 'rgba(212,175,55,0.15)');
    rbGrad.addColorStop(1, 'rgba(212,175,55,0.05)');
    ctx.fillStyle   = rbGrad;
    ctx.strokeStyle = 'rgba(212,175,55,0.4)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.roundRect(rbX, rbY, rbW, rbH, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(212,175,55,0.5)';
    ctx.font      = 'bold 10px Arial';
    ctx.letterSpacing = '0.3em';
    ctx.fillText('RANK ACHIEVED', W / 2, rbY + 22);
    ctx.letterSpacing = '0em';
    const rankGrad2 = ctx.createLinearGradient(W / 2 - 80, 0, W / 2 + 80, 0);
    rankGrad2.addColorStop(0, '#FFF9E5');
    rankGrad2.addColorStop(1, '#D4AF37');
    ctx.fillStyle = rankGrad2;
    ctx.font      = 'bold 28px Arial';
    ctx.fillText(rankText, W / 2, rbY + 54);

    // ── Bottom: two-column signature block ────────────────────────────────────
    const sigY = 780;
    // Left — Director
    const lx = 220;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(200,200,200,0.6)';
    ctx.font      = 'italic 28px Georgia, serif';
    ctx.fillText('Admin Director', lx, sigY - 14);
    ctx.strokeStyle = 'rgba(212,175,55,0.5)';
    ctx.lineWidth   = 1;
    ctx.beginPath(); ctx.moveTo(lx - 90, sigY + 4); ctx.lineTo(lx + 90, sigY + 4); ctx.stroke();
    ctx.fillStyle = 'rgba(212,175,55,0.6)';
    ctx.font      = 'bold 10px Arial';
    ctx.letterSpacing = '0.25em';
    ctx.fillText('DIRECTOR OF ESPORTS', lx, sigY + 22);
    ctx.letterSpacing = '0em';

    // Right — Date
    const rx = W - 220;
    const dateStr = new Date(cert.date || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    ctx.fillStyle = 'rgba(200,200,200,0.85)';
    ctx.font      = 'bold 22px Arial';
    ctx.fillText(dateStr, rx, sigY - 14);
    ctx.strokeStyle = 'rgba(212,175,55,0.5)';
    ctx.lineWidth   = 1;
    ctx.beginPath(); ctx.moveTo(rx - 110, sigY + 4); ctx.lineTo(rx + 110, sigY + 4); ctx.stroke();
    ctx.fillStyle = 'rgba(212,175,55,0.6)';
    ctx.font      = 'bold 10px Arial';
    ctx.letterSpacing = '0.25em';
    ctx.fillText('DATE OF ISSUANCE', rx, sigY + 22);
    ctx.letterSpacing = '0em';

    // ── FF seal (bottom centre) ───────────────────────────────────────────────
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(212,175,55,0.08)';
    ctx.font      = 'bold 70px Arial';
    ctx.fillText('🏆', W / 2, 845);
    ctx.fillStyle = 'rgba(212,175,55,0.3)';
    ctx.font      = 'bold 11px Arial';
    ctx.letterSpacing = '0.15em';
    ctx.fillText('CERTIFIED · FREE FIRE MAX ESPORTS PLATFORM', W / 2, 862);

    resolve(canvas.toDataURL('image/png'));
  });
};

// ─────────────────────────────────────────────────────────────────────────────

const Certificates = () => {
  const { user }                      = useContext(AuthContext);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [generating, setGenerating]     = useState(null); // cert._id being generated
  const [previewSrc, setPreviewSrc]     = useState(null); // base64 for preview modal
  const [previewCert, setPreviewCert]   = useState(null);

  useEffect(() => {
    if (user) fetchCertificates();
    else setLoading(false);
  }, [user]);

  const fetchCertificates = async () => {
    try {
      const token = localStorage.getItem('token');
      const res   = await fetch('/api/certificates/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setCertificates(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching certificates:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (cert) => {
    setGenerating(cert._id);
    try {
      const dataUrl = await generateCertificateImage(cert, user?.username);
      setPreviewSrc(dataUrl);
      setPreviewCert(cert);
    } catch (err) {
      console.error('Certificate generation error:', err);
    } finally {
      setGenerating(null);
    }
  };

  const handleDownload = () => {
    if (!previewSrc || !previewCert) return;
    const a = document.createElement('a');
    a.href     = previewSrc;
    a.download = `certificate-${previewCert.tournament.replace(/\s+/g, '-')}.png`;
    a.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center">
        <div className="w-14 h-14 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] pb-24 font-inter text-white">

      {/* Preview Modal */}
      {previewSrc && previewCert && (
        <div className="fixed inset-0 bg-[#070709] z-[999] flex items-center justify-center p-4 md:p-8 overflow-y-auto"
          onClick={() => { setPreviewSrc(null); setPreviewCert(null); }}>
          
          <div className="relative w-full max-w-5xl my-auto animate-in fade-in zoom-in duration-300"
            onClick={e => e.stopPropagation()}>
            
            {/* Close Button Floating */}
            <button 
              onClick={() => { setPreviewSrc(null); setPreviewCert(null); }}
              className="absolute -top-12 right-0 md:-right-12 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-all z-[1001] group"
            >
              <span className="text-xl group-hover:rotate-90 transition-transform">✕</span>
            </button>

            <div className="bg-[#0d0d14] border border-white/5 rounded-[2rem] p-4 md:p-8 shadow-[0_0_80px_rgba(0,0,0,0.8)]">
              <div className="mb-6 flex justify-between items-end px-2">
                <div>
                  <p className="text-yellow-500 font-black text-[10px] uppercase tracking-[0.3em] mb-1">Official Document</p>
                  <h3 className="text-white font-black text-2xl tracking-tighter">{previewCert.tournament}</h3>
                </div>
                <div className="text-right hidden md:block">
                  <p className="text-gray-500 font-bold text-[10px] uppercase tracking-widest leading-none mb-1">Authenticated</p>
                  <p className="text-gray-400 font-mono text-xs">{previewCert._id.slice(-12).toUpperCase()}</p>
                </div>
              </div>

              {/* Certificate preview image */}
              <div className="relative group mb-8">
                <div className="absolute -inset-1 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-2xl blur opacity-25 group-hover:opacity-40 transition-opacity"></div>
                <img
                  src={previewSrc}
                  alt="Certificate Preview"
                  className="relative w-full h-auto rounded-xl border border-white/5 shadow-2xl"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button onClick={handleDownload}
                  className="group relative overflow-hidden py-5 bg-yellow-500 text-black font-black rounded-2xl uppercase tracking-[0.2em] text-xs transition-all hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_30px_rgba(234,179,8,0.2)] flex items-center justify-center gap-3">
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                  <svg className="w-5 h-5 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span className="relative z-10">Export as HD Image</span>
                </button>
                <button onClick={() => { setPreviewSrc(null); setPreviewCert(null); }}
                  className="py-5 bg-white/[0.03] border border-white/5 text-gray-400 rounded-2xl font-bold hover:bg-white/[0.08] hover:text-white transition-all text-xs uppercase tracking-widest">
                  Return to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="relative pt-[180px] pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-yellow-900/15 via-orange-900/10 to-[#0A0A0B]" />
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-yellow-500/5 rounded-full blur-[150px]" />
        <div className="container mx-auto px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-3 bg-yellow-500/10 border border-yellow-500/20 px-6 py-2.5 rounded-full mb-6">
            <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
            <span className="text-yellow-400 font-black text-xs uppercase tracking-widest">Free Fire MAX · Verified Credentials</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-4">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-300 to-yellow-500">Tournament</span>
            <br />
            <span className="text-white">Certificates</span>
          </h1>
          <p className="text-gray-400 font-light text-lg max-w-xl mx-auto">
            Official proof of your competitive achievements — generated as a downloadable PNG image.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4">

        {!user ? (
          <div className="max-w-xl mx-auto text-center bg-white/[0.03] border border-white/[0.08] p-14 rounded-3xl">
            <span className="text-6xl block mb-4">🔒</span>
            <h2 className="text-2xl font-black mb-3">Login Required</h2>
            <p className="text-gray-400 mb-8 font-light">Please log in to view your tournament certificates.</p>
            <Link to="/login"
              className="px-8 py-4 bg-yellow-500 hover:bg-yellow-400 text-black font-black rounded-xl transition-all inline-block uppercase tracking-widest text-sm">
              Secure Login
            </Link>
          </div>

        ) : certificates.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {certificates.map(cert => (
              <div key={cert._id}
                className="bg-[#0f1117] border border-white/[0.08] hover:border-yellow-500/30 rounded-3xl p-7 relative overflow-hidden group transition-all duration-500 hover:-translate-y-1 shadow-2xl flex flex-col">
                {/* Glow */}
                <div className="absolute -right-10 -top-10 w-44 h-44 bg-yellow-500/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="relative z-10 flex-grow">
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-yellow-400 text-xs font-black uppercase tracking-widest">🏅 Official Certificate</span>
                    <span className="px-3 py-1 bg-yellow-500/10 border border-yellow-500/20 rounded-full text-yellow-400 text-[10px] font-black uppercase tracking-widest">
                      {cert.game || 'FF MAX'}
                    </span>
                  </div>

                  <h3 className="text-2xl font-black text-white mb-2 leading-tight">{cert.tournament}</h3>
                  <p className="text-gray-500 text-sm mb-2 font-medium">Free Fire MAX Tournament</p>

                  <div className="mt-4 bg-yellow-500/[0.06] border border-yellow-500/20 rounded-xl px-5 py-3 inline-block">
                    <p className="text-yellow-400/60 text-[9px] font-black uppercase tracking-widest mb-0.5">Rank Achieved</p>
                    <p className="text-yellow-300 font-black text-xl">{cert.rank}</p>
                  </div>
                </div>

                <div className="relative z-10 mt-6 border-t border-white/[0.06] pt-5">
                  <div className="flex justify-between items-end mb-5">
                    <div>
                      <p className="text-gray-600 text-[9px] uppercase tracking-widest font-black mb-1">Issued To</p>
                      <p className="text-white font-bold">{user.username}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-600 text-[9px] uppercase tracking-widest font-black mb-1">Date</p>
                      <p className="text-gray-300 font-bold font-mono text-sm">
                        {new Date(cert.date || Date.now()).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleGenerate(cert)}
                    disabled={generating === cert._id}
                    className="w-full py-4 bg-gradient-to-r from-yellow-600/20 to-orange-600/20 hover:from-yellow-500/40 hover:to-orange-500/30 border border-yellow-500/30 hover:border-yellow-400/50 text-yellow-400 hover:text-yellow-300 font-black rounded-xl transition-all flex justify-center items-center gap-3 uppercase tracking-widest text-xs disabled:opacity-50 disabled:cursor-wait"
                  >
                    {generating === cert._id ? (
                      <>
                        <div className="w-4 h-4 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Generate &amp; Preview
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

        ) : (
          <div className="max-w-3xl mx-auto text-center bg-white/[0.02] border border-dashed border-white/[0.08] p-20 rounded-3xl">
            <span className="text-7xl block mb-6 opacity-40">📜</span>
            <h3 className="text-3xl font-black text-white mb-4">No Certificates Yet</h3>
            <p className="text-gray-400 text-lg font-light max-w-lg mx-auto mb-10 leading-relaxed">
              Win a tournament to earn your official Free Fire MAX certificate. Certificates are issued by admins after tournament completion.
            </p>
            <Link to="/tournaments"
              className="inline-block px-10 py-5 bg-gradient-to-r from-orange-500 to-red-600 text-white font-black rounded-2xl hover:scale-105 transition-all shadow-[0_0_20px_rgba(249,115,22,0.3)] uppercase tracking-widest text-sm">
              Browse Tournaments
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Certificates;