import React, { useState, useEffect, useCallback } from 'react';

const LIBRARY_TEXT = {
  ua: {
    title: 'Бібліотека створених схем',
    subtitle: 'Керуйте та переглядайте збережені схеми електростанцій',
    createNew: 'Створити нову схему',
    searchPlaceholder: 'Пошук за назвою схеми...',
    allTypes: 'Усі типи',
    loading: 'Завантаження схем із бази даних...',
    empty: 'Схем не знайдено',
    createFirst: 'Створити першу схему',
    deleteTitle: 'Видалити схему',
    confirmDelete: (id) => `Ви впевнені, що хочете видалити схему #${id}?`,
    loadError: 'Помилка завантаження бібліотеки',
    deleteError: 'Помилка при видаленні',
    deleteFail: 'Не вдалося видалити схему',
    author: 'Автор:',
    guest: 'Гість',
    components: 'Компонентів:',
    pcs: 'шт.',
    date: 'Дата:',
    openScheme: 'Відкрити схему'
  },
  en: {
    title: 'Created Scheme Library',
    subtitle: 'Manage and view saved power plant schemes',
    createNew: 'Create new scheme',
    searchPlaceholder: 'Search scheme by name...',
    allTypes: 'All types',
    loading: 'Loading schemes from database...',
    empty: 'No schemes found',
    createFirst: 'Create your first scheme',
    deleteTitle: 'Delete scheme',
    confirmDelete: (id) => `Are you sure you want to delete scheme #${id}?`,
    loadError: 'Error loading library',
    deleteError: 'Error deleting scheme',
    deleteFail: 'Failed to delete scheme',
    author: 'Author:',
    guest: 'Guest',
    components: 'Components:',
    pcs: 'pcs',
    date: 'Date:',
    openScheme: 'Open scheme'
  }
};

function Library({ user, lang = 'ua', onLoadScheme, onCreateNew }) {
  const t = LIBRARY_TEXT[lang] || LIBRARY_TEXT.ua;

  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');

  // Завантаження списку схем лише поточного користувача із БД
  const fetchSchemes = useCallback(async () => {
    const currentUserId = user?.id || user?.user_id;
    if (!currentUserId) {
      setSchemes([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`http://localhost:5000/api/schemes?userId=${currentUserId}`);
      const data = await response.json();
      if (response.ok) {
        setSchemes(data);
      } else {
        alert(data.error || t.loadError);
      }
    } catch (err) {
      console.error('Помилка мережі:', err);
    } finally {
      setLoading(false);
    }
  }, [user, t.loadError]);

  useEffect(() => {
    fetchSchemes();
  }, [fetchSchemes]);

  // Видалення схеми
  const handleDelete = async (schemeId, e) => {
    e.stopPropagation();
    if (!window.confirm(t.confirmDelete(schemeId))) return;

    try {
      const response = await fetch(`http://localhost:5000/api/schemes/${schemeId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setSchemes(schemes.filter((s) => s.scheme_id !== schemeId));
      } else {
        alert(t.deleteError);
      }
    } catch (err) {
      alert(t.deleteFail);
    }
  };

  // Фільтрація схем за пошуком та типом
  const filteredSchemes = schemes.filter((scheme) => {
    const matchesSearch = scheme.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'All' || scheme.type_name === selectedType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="library-container">
      <div className="library-header">
        <div>
          <h2>{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>
        <button className="btn-primary" onClick={onCreateNew}>
          {t.createNew}
        </button>
      </div>

      {/* Панель фільтрів та пошуку */}
      <div className="library-toolbar">
        <input
          type="text"
          placeholder={t.searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />

        <div className="filter-buttons">
          {['All', 'Solar', 'Wind'].map((type) => (
            <button
              key={type}
              className={`filter-btn ${selectedType === type ? 'active' : ''}`}
              onClick={() => setSelectedType(type)}
            >
              {type === 'All' ? t.allTypes : type}
            </button>
          ))}
        </div>
      </div>

      {/* Список карт схем */}
      {loading ? (
        <div className="library-loading">{t.loading}</div>
      ) : filteredSchemes.length === 0 ? (
        <div className="empty-library">
          <p>{t.empty}</p>
          <button className="btn-secondary" onClick={onCreateNew}>
            {t.createFirst}
          </button>
        </div>
      ) : (
        <div className="schemes-grid">
          {filteredSchemes.map((scheme) => (
            <div key={scheme.scheme_id} className="scheme-card">
              <div className="scheme-card-header">
                <span className={`type-badge ${scheme.type_name.toLowerCase()}`}>
                  {scheme.type_name}
                </span>
                <button
                  className="delete-card-btn"
                  onClick={(e) => handleDelete(scheme.scheme_id, e)}
                  title={t.deleteTitle}
                >
                  ✕
                </button>
              </div>

              <h3 className="scheme-title">{scheme.name}</h3>

              <div className="scheme-meta">
                <p>{t.author} <strong>{scheme.author || t.guest}</strong></p>
                <p>{t.components} <strong>{scheme.components_count || 0} {t.pcs}</strong></p>
                <p>{t.date} <strong>{new Date(scheme.created_at).toLocaleDateString(lang === 'ua' ? 'uk-UA' : 'en-US')}</strong></p>
              </div>

              <button
                className="btn-primary open-scheme-btn"
                onClick={() => onLoadScheme(scheme)}
              >
                {t.openScheme}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Library;