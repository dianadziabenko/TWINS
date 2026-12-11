import React from 'react';

const homeTranslations = {
  ua: {
    heroTitle: "Генератор графічних схем електростанцій з ВДЕ",
    heroSubtitle: "Автоматично проєктуйте однолінійні та структурні схеми сонячних (СЕС) і вітрових (ВЕС) електростанцій. Twins допомагає інженерам, проєктувальникам та студентам швидко формувати коректні електричні схеми за заданими параметрами обладнання.",
    startBtn: "ПОЧАТИ СТВОРЕННЯ",
    
    howItWorksTitle: "Як це працює",
    step1Num: "1",
    step1Title: "Оберіть обладнання",
    step1Desc: "Вкажіть тип електростанції (СЕС або ВЕС), склад обладнання та кількість елементів.",
    step2Num: "2",
    step2Title: "Налаштуйте з'єднання",
    step2Desc: "Twins автоматично з'єднає компоненти за стандартами або дозволить задати лінії вручну.",
    step3Num: "3",
    step3Title: "Перегляньте схему",
    step3Desc: "Отримайте готову інтерактивну електричну схему з можливістю редагування вузлів.",
    step4Num: "4",
    step4Title: "Експортуйте результат",
    step4Desc: "Збережіть готову схему у векторному форматі SVG або у вигляді конфігурації JSON.",

    aboutTitle: "Про платформу",
    aboutText: "Twins — це сучасна веб-платформа для автоматизованого створення графічних схем електростанцій на базі відновлюваних джерел енергії. Система поєднує бібліотеку стандартизованих умовних позначень, перевірку топології підключень та інтерактивний редактор для швидкої підготовки технічної документації.",
    aboutList1: "✔ автоматична генерація електричних схем СЕС та ВЕС;",
    aboutList2: "✔ перевірка коректності з'єднань згідно з інженерними стандартами;",
    aboutList3: "✔ підтримка власних елементів та реєстру іконок;",
    aboutList4: "✔ перемикання світлої та темної теми креслення;",
    aboutList5: "✔ експорт готових схем у SVG та JSON.",

    mainFeaturesTitle: "Ключові можливості",
    feat1Title: "Автоматична генерація схем",
    feat1Desc: "Побудова структурованих схем електростанцій на основі обраного переліку обладнання та готових шаблонів.",
    feat2Title: "Інтерактивний редактор",
    feat2Desc: "Зручне переміщення вузлів, додавання чи зміна кабельних ліній безпосередньо на робочому полотні.",
    feat3Title: "Компонентна бібліотека",
    feat3Desc: "Набір векторних позначень (панелі, інвертори, АКБ, лічильники, трансформатори, заземлення) з можливістю розширення.",
    feat4Title: "Валідація топології",
    feat4Desc: "Контроль помилок підключення (наприклад, захист від прямого з'єднання джерел постійного струму з мережею без інвертора).",
    feat5Title: "Портативний експорт",
    feat5Desc: "Збереження готових схем у форматі SVG для документації та JSON для подальшого завантаження чи інтеграції.",

    whyChooseTitle: "Чому обирають Twins",
    whyChooseList: [
      "Швидка побудова однолінійних схем",
      "Вбудовані типові шаблони СЕС та ВЕС",
      "Інтерактивне редагування у браузері",
      "Підтримка світлої та темної теми",
      "Можливість додавати власні компоненти",
      "Збереження схем у персональній бібліотеці"
    ],

    supportedTechTitle: "Підтримувані технології",
    supportedTechList: [
      "React та React Flow",
      "Векторна графіка SVG",
      "Портативний формат JSON",
      "REST API та база даних схем",
      "Модульний реєстр іконок",
      "Адаптивний веб-інтерфейс"
    ],

    footerText: "Twins – Веб-платформа для проєктування та генерації графічних схем електростанцій."
  },
  en: {
    heroTitle: "Renewable Power Plant Scheme Generator",
    heroSubtitle: "Automatically design single-line and structural diagrams for Solar (PV) and Wind power plants. Twins helps engineers, designers, and students quickly build valid electrical schemes based on equipment parameters.",
    startBtn: "START CREATING",

    howItWorksTitle: "How It Works",
    step1Num: "1",
    step1Title: "Select Equipment",
    step1Desc: "Choose the power plant type (Solar or Wind), required components, and their quantities.",
    step2Num: "2",
    step2Title: "Configure Connections",
    step2Desc: "Twins automatically links components by engineering standards or lets you connect lines manually.",
    step3Num: "3",
    step3Title: "Inspect the Scheme",
    step3Desc: "Get a ready-to-use interactive electrical diagram with draggable nodes and editable lines.",
    step4Num: "4",
    step4Title: "Export the Result",
    step4Desc: "Download your finished diagram in vector SVG format or portable JSON configuration.",

    aboutTitle: "About the Platform",
    aboutText: "Twins is a modern web platform designed for automated generation of electrical schemes for renewable energy power plants. The system combines standardized vector symbols, connection topology validation, and an interactive canvas editor to streamline technical documentation.",
    aboutList1: "✔ automatic generation of Solar and Wind plant diagrams;",
    aboutList2: "✔ connection validation according to electrical standards;",
    aboutList3: "✔ support for custom elements and icon registries;",
    aboutList4: "✔ light and dark diagram theme switching;",
    aboutList5: "✔ export of finished diagrams to SVG and JSON.",

    mainFeaturesTitle: "Main Features",
    feat1Title: "Automatic Scheme Generation",
    feat1Desc: "Generate structured power plant layouts from selected equipment lists or built-in templates.",
    feat2Title: "Interactive Canvas Editor",
    feat2Desc: "Freely arrange nodes and add or modify power lines directly on the interactive workspace.",
    feat3Title: "Component Library",
    feat3Desc: "Standardized vector symbols (PV panels, inverters, batteries, meters, transformers, grounding) with custom extensions.",
    feat4Title: "Topology Validation",
    feat4Desc: "Prevents invalid wiring such as connecting DC sources directly to the AC grid without an inverter.",
    feat5Title: "Portable Export",
    feat5Desc: "Export crisp SVG schematics for documentation and JSON files for reloading or sharing.",

    whyChooseTitle: "Why Choose Twins",
    whyChooseList: [
      "Fast single-line diagram creation",
      "Built-in Solar & Wind templates",
      "Interactive browser-based editing",
      "Light and dark theme support",
      "Custom equipment & icon support",
      "Personal cloud scheme library"
    ],

    supportedTechTitle: "Supported Technologies",
    supportedTechList: [
      "React & React Flow",
      "Vector SVG Graphics",
      "Portable JSON Format",
      "REST API & Scheme Database",
      "Modular Icon Registry",
      "Responsive Web Interface"
    ],

    footerText: "Twins – Web platform for designing and generating power plant electrical schemes."
  }
};

const Home = ({ lang = 'ua', onStart }) => {
  const t = homeTranslations[lang] || homeTranslations.ua;

  return (
    <div className="home-container">
      <section className="hero">
        <h1>{t.heroTitle}</h1>
        <p className="hero-subtitle">
          {t.heroSubtitle}
        </p>
        <button className="btn-primary start-btn" onClick={onStart}>
          {t.startBtn}
        </button>
      </section>

      <section className="section">
        <h2>{t.howItWorksTitle}</h2>
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-num">{t.step1Num}</div>
            <h3>{t.step1Title}</h3>
            <p>{t.step1Desc}</p>
          </div>
          <div className="step-card">
            <div className="step-num">{t.step2Num}</div>
            <h3>{t.step2Title}</h3>
            <p>{t.step2Desc}</p>
          </div>
          <div className="step-card">
            <div className="step-num">{t.step3Num}</div>
            <h3>{t.step3Title}</h3>
            <p>{t.step3Desc}</p>
          </div>
          <div className="step-card">
            <div className="step-num">{t.step4Num}</div>
            <h3>{t.step4Title}</h3>
            <p>{t.step4Desc}</p>
          </div>
        </div>
      </section>

      <section className="section about-section">
        <h2>{t.aboutTitle}</h2>
        <p className="about-text">
          {t.aboutText}
        </p>
        <ul className="platform-list">
          <li>{t.aboutList1}</li>
          <li>{t.aboutList2}</li>
          <li>{t.aboutList3}</li>
          <li>{t.aboutList4}</li>
          <li>{t.aboutList5}</li>
        </ul>
      </section>

      <section className="section">
        <h2>{t.mainFeaturesTitle}</h2>
        <div className="features-grid">
          <div className="feature-card">
            <h3>{t.feat1Title}</h3>
            <p>{t.feat1Desc}</p>
          </div>
          <div className="feature-card">
            <h3>{t.feat2Title}</h3>
            <p>{t.feat2Desc}</p>
          </div>
          <div className="feature-card">
            <h3>{t.feat3Title}</h3>
            <p>{t.feat3Desc}</p>
          </div>
          <div className="feature-card">
            <h3>{t.feat4Title}</h3>
            <p>{t.feat4Desc}</p>
          </div>
          <div className="feature-card">
            <h3>{t.feat5Title}</h3>
            <p>{t.feat5Desc}</p>
          </div>
        </div>
      </section>

      <section className="section tech-section">
        <div className="tech-col">
          <h3>{t.whyChooseTitle}</h3>
          <ul>
            {t.whyChooseList.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="tech-col">
          <h3>{t.supportedTechTitle}</h3>
          <ul>
            {t.supportedTechList.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="footer">
        {t.footerText}
      </footer>
    </div>
  );
};

export default Home;