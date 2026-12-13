const education = document.querySelector('#education');

// The no-layer layout keeps the static English document, just like work history.
if (getComputedStyle(education).getPropertyValue('--color-canvas')) enhanceEducation();

function enhanceEducation() {
    const cities = education.querySelectorAll('[data-city]');
    const universities = education.querySelector('[data-universities]');
    const languages = education.querySelectorAll('[data-locale]');
    const translations = {
        heading: ['Εκπαίδευση', 'Formation'],
        country: ['Ηνωμένο Βασίλειο', 'Royaume-Uni'],
        science: ['Πληροφορική', 'Informatique'],
        management: ['Διοίκηση, Πληροφοριακά Συστήματα και Καινοτομία', 'Management, systèmes d’information et innovation'],
        languages: ['Γλώσσες', 'Langues'],
        switch: ['Γλώσσα εκπαίδευσης', 'Traduire la formation'],
        el: ['Ελληνικά', 'Grec'],
        en: ['Αγγλικά', 'Anglais'],
        fr: ['Γαλλικά', 'Français'],
        elLevel: ['Μητρική ή δίγλωσση επάρκεια', 'Langue maternelle ou bilingue'],
        enLevel: ['Πλήρης επαγγελματική επάρκεια', 'Maîtrise professionnelle complète'],
        frLevel: ['Στοιχειώδης γνώση', 'Niveau élémentaire'],
        awards: ['Διακρίσεις και βραβεία', 'Distinctions et récompenses'],
        scholarship: ['Υποτροφία επίδοσης', 'Bourse au mérite'],
        hours: ['Επίσημα αναγνωρισμένες ώρες εθελοντισμού', 'Heures de bénévolat reconnues'],
        external: [' (ανοίγει σε νέα καρτέλα)', ' (s’ouvre dans un nouvel onglet)'],
    };
    const copy = [...education.querySelectorAll('[data-copy]')].map(element => {
        const [el, fr] = translations[element.dataset.copy];
        return { element, el, fr, en: element.textContent };
    });

    function select(buttons, initial, update) {
        function activate(selected) {
            for (const button of buttons) button.setAttribute('aria-pressed', button === selected);
            update(selected);
        }
        for (const button of buttons) {
            button.disabled = false;
            button.onclick = () => activate(button);
        }
        activate(initial);
    }

    select(cities, cities[0], selected => {
        cities.forEach((city, i) => universities.children[i].setAttribute('aria-current', city === selected));
    });
    education.querySelector('[data-rail]').classList.remove('hidden');
    education.querySelector('[data-copy=switch]').classList.remove('hidden');
    select(languages, languages[1], selected => {
        const locale = selected.dataset.locale;
        education.lang = locale;
        for (const entry of copy) entry.element.textContent = entry[locale];
    });
}
