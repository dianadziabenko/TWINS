import React, { useState, useEffect } from 'react';

function AdminPanel({ lang = 'ua', onOpenScheme }) {
  const [users, setUsers] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [activeTab, setActiveTab] = useState('users');

  useEffect(() => {
    fetch('http://localhost:5000/api/admin/users')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setUsers(data);
      })
      .catch((err) => console.error(err));

    fetch('http://localhost:5000/api/schemes')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setSchemes(data);
      })
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="container" style={{ maxWidth: '1000px' }}>
      <h2>⚙️ {lang === 'ua' ? 'Панель Адміністратора' : 'Admin Dashboard'}</h2>

      <div className="filter-buttons" style={{ marginBottom: '20px' }}>
        <button
          type="button"
          className={`filter-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          👥 {lang === 'ua' ? 'Користувачі' : 'Users'} ({users.length})
        </button>
        <button
          type="button"
          className={`filter-btn ${activeTab === 'schemes' ? 'active' : ''}`}
          onClick={() => setActiveTab('schemes')}
        >
          📂 {lang === 'ua' ? 'Усі Схеми' : 'All Schemes'} ({schemes.length})
        </button>
      </div>

      {activeTab === 'users' ? (
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--text-color)' }}>
              <th style={{ padding: '10px 8px' }}>ID</th>
              <th style={{ padding: '10px 8px' }}>{lang === 'ua' ? 'Користувач' : 'Username'}</th>
              <th style={{ padding: '10px 8px' }}>Email</th>
              <th style={{ padding: '10px 8px' }}>{lang === 'ua' ? 'Роль' : 'Role'}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} style={{ borderBottom: '1px solid var(--card-border)' }}>
                <td style={{ padding: '10px 8px' }}>{u.id}</td>
                <td style={{ padding: '10px 8px' }}><strong>{u.username}</strong></td>
                <td style={{ padding: '10px 8px' }}>{u.email}</td>
                <td style={{ padding: '10px 8px' }}>{u.role || 'User'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--text-color)' }}>
              <th style={{ padding: '10px 8px' }}>ID</th>
              <th style={{ padding: '10px 8px' }}>{lang === 'ua' ? 'Назва' : 'Name'}</th>
              <th style={{ padding: '10px 8px' }}>{lang === 'ua' ? 'Тип' : 'Type'}</th>
              <th style={{ padding: '10px 8px' }}>{lang === 'ua' ? 'Автор' : 'Author'}</th>
              <th style={{ padding: '10px 8px' }}>{lang === 'ua' ? 'Дата' : 'Date'}</th>
              <th style={{ padding: '10px 8px', textAlign: 'right' }}>{lang === 'ua' ? 'Дія' : 'Action'}</th>
            </tr>
          </thead>
          <tbody>
            {schemes.map((s) => (
              <tr
                key={s.scheme_id || s.id}
                onClick={() => onOpenScheme && onOpenScheme(s)}
                style={{
                  borderBottom: '1px solid var(--card-border)',
                  cursor: onOpenScheme ? 'pointer' : 'default'
                }}
              >
                <td style={{ padding: '10px 8px' }}>{s.scheme_id || s.id}</td>
                <td style={{ padding: '10px 8px' }}>
                  <strong style={{ textDecoration: 'underline' }}>{s.name}</strong>
                </td>
                <td style={{ padding: '10px 8px' }}>{s.type_name}</td>
                <td style={{ padding: '10px 8px' }}>{s.author || 'Guest'}</td>
                <td style={{ padding: '10px 8px' }}>{new Date(s.created_at).toLocaleDateString()}</td>
                <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '13px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onOpenScheme) onOpenScheme(s);
                    }}
                  >
                    👁 {lang === 'ua' ? 'Відкрити' : 'Open'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default AdminPanel;