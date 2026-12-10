const STORAGE_KEY = "archivum_xiii_progress";

let game = {
    playerId: null,
    chapter: 1,
    completed: []
};

function normalize(value) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[–—−]/g, "-")
        .replace(/\s/g, "")
        .toUpperCase();
}

function saveProgress() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(game)
        );
    } catch (error) {
        console.warn("Postup nelze uložit.", error);
    }
}

function loadProgress() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if (saved && PLAYERS[saved.playerId] &&
            [1, 2].includes(saved.chapter)) {
            game = saved;
            return true;
        }
    } catch (error) {
        console.warn("Postup nelze načíst.", error);
    }

    return false;
}

function renderChapter() {
    document.getElementById("gameMenu").hidden = false;
    const panel = document.querySelector(".login");

    if (game.chapter === 1) {
        panel.innerHTML = `
            <div class="chapter-number">
                KAPITOLA I.
            </div>

            <h2>Zapomenutá zásilka</h2>

            <p class="chapter-text">
                Vaše přístupové údaje byly
                úspěšně ověřeny.
            </p>

            <p class="chapter-text">
                Písemnosti uložené Matthiasem
                Kellerem dne 24. prosince 1926
                jsou Vám nyní postupně
                zpřístupňovány.
            </p>

            <p class="chapter-text">
                Než přistoupíte k jejich
                prozkoumání, ujistěte se,
                že jste se důkladně seznámili
                s jeho úvodním dopisem.
            </p>

            <label class="confirmation">
                <input type="checkbox"
                       id="letterConfirmed">
                <span>
                    Potvrzuji přečtení úvodního
                    dopisu Matthiase Kellera.
                </span>
            </label>

            <button id="continueButton" disabled>
                Pokračovat
            </button>
        `;

        const checkbox =
            document.getElementById("letterConfirmed");

        const button =
            document.getElementById("continueButton");

        checkbox.addEventListener("change", () => {
            button.disabled = !checkbox.checked;
        });

        button.addEventListener("click", () => {
            if (!checkbox.checked) return;

            game.completed = [1];
            game.chapter = 2;

            saveProgress();
            renderChapter();
        });
    }

    else if (game.chapter === 2) {
        panel.innerHTML = `
            <div class="chapter-number">
                KAPITOLA II.
            </div>

            <h2>Smrt na panství Hartenhof</h2>

            <p class="chapter-text">
                Dne 24. prosince 1896 byl
                ve své pracovně nalezen mrtvý
                Leopold von Hartenberg,
                majitel panství Hartenhof
                a zakladatel soukromé společnosti
                Societas Arcana.
            </p>

            <p class="chapter-text">
                Jeho smrt byla označena
                za přirozenou. Případ nebyl
                dále vyšetřován.
            </p>

            <p class="chapter-text">
                Mezi písemnostmi, které Matthias
                Keller uchovával až do roku 1926,
                se však nacházejí dokumenty
                zpochybňující tehdejší závěry.
            </p>

            <div class="instruction">
                Vyhledejte ve své zásilce
                dokument A–01.
            </div>
        `;
    }

    window.scrollTo(0, 0);
}

document.getElementById("loginForm")
    .addEventListener("submit", function(event) {
        event.preventDefault();

        const id = normalize(
            document.getElementById("accessId").value
        );

        const password = normalize(
            document.getElementById("password").value
        );

        const player = PLAYERS[id];

        if (!player || player.password !== password) {
            document.getElementById("message")
                .textContent =
                "Přístupové označení nebo heslo není správné.";
            return;
        }

        game.playerId = id;
        game.chapter = 1;
        game.completed = [];

        saveProgress();
        renderChapter();
    });

if (loadProgress()) {
    renderChapter();
}

const menuToggle =
    document.getElementById("menuToggle");

const menuDropdown =
    document.getElementById("menuDropdown");

menuToggle.addEventListener("click", () => {
    menuDropdown.hidden = !menuDropdown.hidden;

    menuToggle.setAttribute(
        "aria-expanded",
        String(!menuDropdown.hidden)
    );
});

document.addEventListener("click", (event) => {
    if (!document.getElementById("gameMenu")
        .contains(event.target)) {
        menuDropdown.hidden = true;
        menuToggle.setAttribute("aria-expanded", "false");
    }
});

document.getElementById("restartGame")
    .addEventListener("click", () => {
        const confirmed = window.confirm(
            "Opravdu chcete začít znovu? " +
            "Veškerý dosavadní postup bude vymazán."
        );

        if (confirmed) {
            localStorage.removeItem(STORAGE_KEY);
            window.location.reload();
        }
    });
