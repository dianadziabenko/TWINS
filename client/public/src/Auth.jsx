import React, { useState } from 'react';

const authTranslations = {
  ua: {
    loginTitle: "Авторизація",
    registerTitle: "Реєстрація",
    emailLabel: "Email адреса:",
    passwordLabel: "Пароль:",
    usernameLabel: "Ім'я користувача:",
    emailPlaceholder: "example@mail.com",
    passwordPlaceholder: "••••••••",
    usernamePlaceholder: "User123",
    loginBtn: "УВІЙТИ",
    registerBtn: "ЗАРЕЄСТРУВАТИСЯ",
    noAccount: "Немає акаунту?",
    hasAccount: "Вже є акаунт?",
    toggleRegister: "Зареєструватися",
    toggleLogin: "Увійти"
  },
  en: {
    loginTitle: "Authorisation",
    registerTitle: "Registration",
    emailLabel: "Email address:",
    passwordLabel: "Password:",
    usernameLabel: "Username:",
    emailPlaceholder: "example@mail.com",
    passwordPlaceholder: "••••••••",
    usernamePlaceholder: "User123",
    loginBtn: "LOGIN",
    registerBtn: "REGISTER",
    noAccount: "Don't have an account?",
    hasAccount: "Already have an account?",
    toggleRegister: "Register",
    toggleLogin: "Sign In"
  }
};

function Auth({ lang = 'ua', onLoginSuccess }) {
  const t = authTranslations[lang] || authTranslations.ua;
  const [isRegister, setIsRegister] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(''); // Виправлено: назва змінної має бути password
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister 
      ? { email, password, username } 
      : { email, password };

    try {
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || (lang === 'ua' ? 'Помилка авторизації' : 'Authentication error'));
        return;
      }

      if (isRegister) {
        alert(lang === 'ua' ? 'Успішно зареєстровано! Тепер увійдіть.' : 'Registration successful! Please login.');
        setIsRegister(false);
        setPassword('');
      } else {
        onLoginSuccess(data.user);
      }
    } catch (err) {
      setError(lang === 'ua' ? 'Помилка зєднання з сервером' : 'Server connection error');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2>{isRegister ? t.registerTitle : t.loginTitle}</h2>

        {error && <div className="auth-error-msg">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {isRegister && (
            <div className="auth-field">
              <label>{t.usernameLabel}</label>
              <input
                type="text"
                placeholder={t.usernamePlaceholder}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          )}

          <div className="auth-field">
            <label>{t.emailLabel}</label>
            <input
              type="email"
              placeholder={t.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label>{t.passwordLabel}</label>
            <input
              type="password"
              placeholder={t.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-submit-btn">
            {isRegister ? t.registerBtn : t.loginBtn}
          </button>
        </form>

        <div className="auth-toggle-box">
          <span>{isRegister ? t.hasAccount : t.noAccount}</span>
          <button
            type="button"
            className="auth-toggle-btn"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
          >
            {isRegister ? t.toggleLogin : t.toggleRegister}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Auth;