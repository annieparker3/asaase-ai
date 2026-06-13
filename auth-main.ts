import {
  getSession,
  mapSupabaseAuthError,
  onAuthStateChange,
  redirectToApp,
  resetPassword,
  signIn,
  signInWithGoogle,
  signUp,
} from './utils/auth';
import { isSupabaseConfigured } from './utils/supabase';

const params = new URLSearchParams(window.location.search);
let mode = params.get('mode') === 'signup' ? 'signup' : 'signin';

const tabSignin = document.getElementById('tab-signin') as HTMLButtonElement;
const tabSignup = document.getElementById('tab-signup') as HTMLButtonElement;
const nameField = document.getElementById('name-field') as HTMLDivElement;
const submitBtn = document.getElementById('submit-btn') as HTMLButtonElement;
const googleBtn = document.getElementById('google-btn') as HTMLButtonElement;
const subtitle = document.getElementById('auth-subtitle') as HTMLParagraphElement;
const errorMsg = document.getElementById('error-msg') as HTMLParagraphElement;
const successMsg = document.getElementById('success-msg') as HTMLParagraphElement;
const emailInput = document.getElementById('email') as HTMLInputElement;
const forgotLink = document.getElementById('forgot-link') as HTMLAnchorElement;
const authForm = document.getElementById('auth-form') as HTMLFormElement;

function setMode(next: 'signin' | 'signup') {
  mode = next;
  const isSignup = mode === 'signup';

  tabSignin.classList.toggle('active', !isSignup);
  tabSignup.classList.toggle('active', isSignup);
  tabSignin.setAttribute('aria-selected', String(!isSignup));
  tabSignup.setAttribute('aria-selected', String(isSignup));
  nameField.classList.toggle('show', isSignup);
  forgotLink.classList.toggle('hidden', isSignup);
  submitBtn.textContent = isSignup ? 'Create Account' : 'Sign In';
  subtitle.textContent = isSignup
    ? 'Create your free account to get started'
    : 'Sign in to access your AI brain';

  const passwordInput = document.getElementById('password') as HTMLInputElement;
  passwordInput.autocomplete = isSignup ? 'new-password' : 'current-password';
  errorMsg.textContent = '';
  successMsg.textContent = '';
}

function getOAuthErrorMessage(): string | null {
  const oauthError = params.get('error_description') || params.get('error');
  if (!oauthError) return null;

  try {
    return decodeURIComponent(oauthError.replace(/\+/g, ' '));
  } catch {
    return oauthError;
  }
}

function setGoogleLoading(loading: boolean) {
  googleBtn.disabled = loading;
  submitBtn.disabled = loading;
  googleBtn.textContent = loading ? 'Redirecting to Google…' : '';
  if (!loading) {
    googleBtn.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
      Continue with Google
    `;
  }
}

async function init() {
  if (!isSupabaseConfigured) {
    errorMsg.textContent =
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and restart the dev server.';
    submitBtn.disabled = true;
    googleBtn.disabled = true;
    return;
  }

  const oauthError = getOAuthErrorMessage();
  if (oauthError) {
    errorMsg.textContent = mapSupabaseAuthError(oauthError);
    window.history.replaceState({}, document.title, '/auth.html');
  }

  onAuthStateChange((session) => {
    if (session) redirectToApp();
  });

  const session = await getSession();
  if (session) {
    redirectToApp();
    return;
  }

  if (params.get('email')) {
    emailInput.value = params.get('email') || '';
  }

  tabSignin.addEventListener('click', () => setMode('signin'));
  tabSignup.addEventListener('click', () => setMode('signup'));
  setMode(mode);

  googleBtn.addEventListener('click', async () => {
    errorMsg.textContent = '';
    successMsg.textContent = '';
    setGoogleLoading(true);

    try {
      const { data, error } = await signInWithGoogle();
      if (error) {
        errorMsg.textContent = mapSupabaseAuthError(error.message);
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } finally {
      setGoogleLoading(false);
    }
  });

  forgotLink.addEventListener('click', async e => {
    e.preventDefault();
    errorMsg.textContent = '';
    successMsg.textContent = '';

    const email = emailInput.value.trim();
    if (!email) {
      errorMsg.textContent = 'Enter your email above, then click forgot password.';
      return;
    }

    submitBtn.disabled = true;
    const { error } = await resetPassword(email);
    submitBtn.disabled = false;

    if (error) {
      errorMsg.textContent = mapSupabaseAuthError(error.message);
      return;
    }

    successMsg.textContent = 'Password reset link sent. Check your email.';
  });

  authForm.addEventListener('submit', async e => {
    e.preventDefault();
    errorMsg.textContent = '';
    successMsg.textContent = '';

    const email = emailInput.value.trim();
    const password = (document.getElementById('password') as HTMLInputElement).value;
    const name = (document.getElementById('name') as HTMLInputElement).value.trim();

    if (!email || !password) {
      errorMsg.textContent = 'Please fill in all required fields.';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = mode === 'signup' ? 'Creating account…' : 'Signing in…';

    try {
      if (mode === 'signup') {
        if (!name) {
          errorMsg.textContent = 'Please enter your name.';
          return;
        }
        if (password.length < 6) {
          errorMsg.textContent = 'Password must be at least 6 characters.';
          return;
        }

        const { data, error } = await signUp(email, password, name);
        if (error) {
          errorMsg.textContent = mapSupabaseAuthError(error.message);
          return;
        }

        if (data.session) {
          redirectToApp();
          return;
        }

        successMsg.textContent =
          'Account created! Check your email to confirm, then sign in.';
        setMode('signin');
        return;
      }

      const { error } = await signIn(email, password);
      if (error) {
        errorMsg.textContent = mapSupabaseAuthError(error.message);
        return;
      }

      redirectToApp();
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = mode === 'signup' ? 'Create Account' : 'Sign In';
    }
  });
}

init();

/* Subtle particle background */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('particles') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let nodes: Array<{ x: number; y: number; vx: number; vy: number }> = [];
  let W = 0;
  let H = 0;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function initParticles() {
    resize();
    nodes = Array.from({ length: 35 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    nodes.forEach(n => {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(122, 239, 255, 0.35)';
      ctx.fill();
    });

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (dist < 100) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(75, 108, 247, ${0.2 * (1 - dist / 100)})`;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => {
    initParticles();
  });
  initParticles();
  draw();
})();
