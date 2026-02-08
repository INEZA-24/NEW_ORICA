// Shared theme toggle logic for all pages
(function() {
    const STORAGE_KEY = 'orica_theme';

    function readStoredTheme() {
        try {
            const settings = JSON.parse(localStorage.getItem('orica_settings') || '{}');
            if (settings && settings.theme) {
                return settings.theme;
            }
        } catch (e) {
            // Ignore parse errors and fall back
        }

        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) return stored;

        return 'light';
    }

    function saveTheme(theme) {
        localStorage.setItem(STORAGE_KEY, theme);

        try {
            const settings = JSON.parse(localStorage.getItem('orica_settings') || '{}');
            const updated = { ...settings, theme };
            localStorage.setItem('orica_settings', JSON.stringify(updated));
        } catch (e) {
            localStorage.setItem('orica_settings', JSON.stringify({ theme }));
        }

        if (window.oricaData && typeof window.oricaData.updateSettings === 'function') {
            window.oricaData.updateSettings({ theme });
        }
    }

    function updateToggleIcon(theme) {
        const themeToggle = document.getElementById('themeToggle');
        if (!themeToggle) return;

        const sunIcon = themeToggle.querySelector('.fa-sun');
        const moonIcon = themeToggle.querySelector('.fa-moon');

        if (!sunIcon || !moonIcon) return;

        if (theme === 'dark') {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        } else {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        }
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        updateToggleIcon(theme);
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        applyTheme(newTheme);
        saveTheme(newTheme);
    }

    function bindToggle() {
        const themeToggle = document.getElementById('themeToggle');
        if (!themeToggle) return;
        if (themeToggle.dataset.bound === 'true') return;

        themeToggle.addEventListener('click', toggleTheme);
        themeToggle.dataset.bound = 'true';
    }

    function syncTheme() {
        const theme = readStoredTheme();
        applyTheme(theme);
    }

    document.addEventListener('DOMContentLoaded', function() {
        syncTheme();
        bindToggle();
    });

    window.oricaTheme = {
        apply: applyTheme,
        toggle: toggleTheme,
        sync: syncTheme,
        bind: bindToggle
    };
})();
