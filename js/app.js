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
            [1, 2, 3].includes(saved.chapter)) {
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
            game.phase = "intro";

            saveProgress();
            renderChapter();
        });
    }

    else if (game.chapter === 2 && (!game.phase || game.phase === "intro")) {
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
            <label class="confirmation">
                <input type="checkbox" id="a01Confirmed">
                <span>Potvrzuji přečtení dokumentu A–01.</span>
            </label>
            <button id="a01Next" disabled>Pokračovat</button>
        `;
        const check = document.getElementById("a01Confirmed");
        const next = document.getElementById("a01Next");
        check.addEventListener("change", () => { next.disabled = !check.checked; });
        next.addEventListener("click", () => {
            if (check.checked) advancePhase("documents");
        });
    }

    else if (game.chapter === 2) {
        renderChapterTwo(panel);
    }

    else if (game.chapter === 3) {
        panel.innerHTML = chapterTwoHeading("III.", "Dvě závěti") +
            '<p class="chapter-text">Archivní písemnosti této kapitoly se připravují ke zpřístupnění.</p>';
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
        game.phase = "intro";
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


function advancePhase(phase) {
    game.phase = phase;
    saveProgress();
    renderChapter();
}

function chapterTwoHeading(number = "II.", title = "Smrt na panství Hartenhof") {
    return '<div class="chapter-number">KAPITOLA ' + number + '</div><h2>' + title + '</h2>';
}

function chapterTwoDocuments() {
    const docs = [
        ["A–02", "Lékařská zpráva",
            '<h3>LÉKAŘSKÁ ZPRÁVA</h3><p>Panství Hartenhof<br>Dne 24. prosince 1896</p>' +
            '<p>Na panství Hartenhof dostavil jsem se na základě přivolání o sedmé hodině ranní.</p>' +
            '<p>Bezprostředně po svém příjezdu provedl jsem ohledání těla pana Leopolda von Hartenberga.</p>' +
            '<p>Za příčinu skonu stanoveno náhlé selhání srdce.</p><p>Známek násilí neshledáno.</p>' +
            '<p style="text-align:right"><i>Dr. Viktor Weiss</i><br>domácí lékař panství Hartenhof</p>'],
        ["A–03", "Výpověď služebné",
            '<h3>ZÁZNAM SVĚDECKÉ VÝPOVĚDI</h3><p>Dne 26. prosince 1896</p>' +
            '<p>Vypovídající: Agnes Bauerová, služebná na panství Hartenhof</p>' +
            '<p>Když jsem o šesté hodině ranní vstoupila do pracovny, nalezla jsem milostpána bez hnutí. Ihned jsem vyrozuměla paní domu.</p>' +
            '<p>Co se pana doktora týče, zahlédla jsem jej již před pátou hodinou ranní na chodbě vedoucí ku pracovně.</p>' +
            '<p style="text-align:right"><i>Agnes Bauerová</i></p>'],
        ["A–04", "Kniha příjezdů na panství",
            '<h3>KNIHA PŘÍJEZDŮ A ODJEZDŮ</h3><p>Panství Hartenhof<br>Dne 23.–24. prosince 1896</p>' +
            '<table style="width:100%;border-collapse:collapse;font-size:0.85em;text-align:left"><thead><tr><th>Datum</th><th>Čas</th><th>Osoba</th><th>Záznam</th></tr></thead><tbody>' +
            [
                ["23. 12. 1896", "18.40", "Friedrich Adler", "Příjezd"],
                ["23. 12. 1896", "19.15", "Josef Richter", "Odjezd"],
                ["24. 12. 1896", "04.35", "Dr. Viktor Weiss", "Příjezd"],
                ["24. 12. 1896", "07.45", "Dr. Viktor Weiss", "Odjezd"],
                ["24. 12. 1896", "08.10", "Friedrich Adler", "Odjezd"]
            ].map(row => '<tr>' + row.map(cell => '<td style="border-top:1px solid #aa9875;padding:6px 3px;overflow-wrap:normal">' + cell + '</td>').join('') + '</tr>').join('') +
            '</tbody></table><p><i>Záznam vrátného panství Hartenhof</i></p>']
    ];
    return docs.map(doc =>
        '<details style="border:1px solid var(--border);margin:12px 0;text-align:left">' +
        '<summary style="cursor:pointer;padding:15px;color:var(--gold-light);font-size:19px">' + doc[0] + ' — ' + doc[1] + '</summary>' +
        '<article style="background:#e9dec6;color:#493928;padding:15px;line-height:1.45;font-size:18px;overflow-x:auto">' + doc[2] + '</article></details>'
    ).join('');
}

function renderChapterTwo(panel) {
    const heading = chapterTwoHeading();
    if (game.phase === "documents") {
        panel.innerHTML = heading +
            '<p class="chapter-text">K případu úmrtí Leopolda von Hartenberga se dochovaly následující archivní písemnosti.</p>' +
            chapterTwoDocuments() +
            '<button id="protocolNext" style="margin-top:16px">Přejít k vyšetřovacímu protokolu</button>';
        document.getElementById("protocolNext").addEventListener("click", () => advancePhase("protocol"));
    } else if (game.phase === "protocol") {
        panel.innerHTML = heading +
            '<h3 style="color:var(--gold-light)">Vyšetřovací protokol č. 01</h3><p>Rozpor ve svědectvích</p>' +
            '<form id="protocol01"><fieldset style="border:0;padding:0;text-align:left;margin:20px 0"><legend class="chapter-text">1. Čí přítomnost na panství neodpovídá veřejně uváděným okolnostem Leopoldovy smrti?</legend>' +
            ["Matthias Keller", "Viktor Weiss", "Friedrich Adler", "Eleonora von Hartenbergová"].map((name,i) =>
                '<label class="confirmation" style="padding:8px 0"><input type="radio" name="person" value="' + i + '" required><span>' + name + '</span></label>').join('') +
            '</fieldset><label for="arrivalTime" class="chapter-text" style="font-family:inherit;letter-spacing:0">2. Který časový údaj v dochovaných písemnostech prokazuje tuto nesrovnalost?</label>' +
            '<input id="arrivalTime" type="text" placeholder="HH:MM" autocomplete="off" required>' +
            '<button type="submit">Ověřit protokol</button><p id="message" role="status"></p></form>' +
            '<details style="margin:20px 0;text-align:left"><summary style="cursor:pointer;color:var(--gold-light);padding:10px">Vyžádat nápovědu</summary><p class="chapter-text">Porovnejte čas příjezdu lékaře uvedený v novinovém článku se záznamy v knize příjezdů na panství.</p></details>' +
            '<details style="text-align:left"><summary style="cursor:pointer;color:var(--gold-light);padding:10px">Znovu prohlédnout písemnosti</summary>' + chapterTwoDocuments() + '</details>';
        document.getElementById("protocol01").addEventListener("submit", event => {
            event.preventDefault();
            const person = new FormData(event.currentTarget).get("person");
            const time = document.getElementById("arrivalTime").value.trim().replace(/\s/g,"").replace(".",":");
            if (person === "1" && /^(?:0?4:35)$/.test(time)) {
                if (!game.completed.includes(2)) game.completed.push(2);
                advancePhase("conclusion");
            } else {
                document.getElementById("message").textContent = "Protokol obsahuje nesrovnalosti. Prozkoumejte písemnosti a zkuste to znovu.";
            }
        });
    } else if (game.phase === "conclusion") {
        panel.innerHTML = heading +
            '<div class="instruction">Vyšetřovací protokol č. 01 ověřen.</div>' +
            '<p class="chapter-text">Dr. Viktor Weiss se na panství nacházel již v 4:35, tedy ještě před nalezením těla. Veřejnosti však bylo sděleno, že dorazil až v 7:00.</p>' +
            '<p class="chapter-text">Proč byla jeho přítomnost zatajena? Tři dny před svou smrtí učinil Leopold důležité rozhodnutí týkající se své poslední vůle.</p>' +
            '<button id="chapterThreeNext">Pokračovat do kapitoly III.</button>';
        document.getElementById("chapterThreeNext").addEventListener("click", () => {
            game.chapter = 3;
            advancePhase("intro");
        });
    } else {
        advancePhase("intro");
    }
}
