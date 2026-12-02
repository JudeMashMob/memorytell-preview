document.addEventListener('submit',function(e){if(e.target.matches('.mt-review-form')){e.preventDefault();e.target.querySelector('[role=status]').textContent='Review form tested. No message was sent.';}});
(() => {
    const compact = window.matchMedia('(max-width: 1024px)');
    const menus = document.querySelectorAll('.mt-mobile-nav');
    const sync = () => {
        for (const button of document.querySelectorAll('.mt-form-slot input[type="submit"], .mt-form-slot .mt-review-form button[type="submit"]')) {
            const input = button.tagName === 'INPUT';
            const label = input ? button.value : button.textContent;
            if (label !== 'Submit' && !button.dataset.mtDefaultSubmit) continue;
            if (!button.dataset.mtDefaultSubmit) button.dataset.mtDefaultSubmit = label;
            const next = compact.matches ? 'Send enquiry' : button.dataset.mtDefaultSubmit;
            if (input) button.value = next;
            else button.textContent = next;
        }
        for (const menu of menus) menu.open = false;
    };
    for (const menu of menus) {
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menu.open) {
                menu.open = false;
                menu.querySelector('summary').focus();
            }
        });
        menu.addEventListener('click', event => {
            if (event.target.closest('a')) menu.open = false;
        });
        document.addEventListener('click', event => {
            if (menu.open && !menu.contains(event.target)) menu.open = false;
        });
    }
    compact.addEventListener('change', sync);
    sync();
})();
