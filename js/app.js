const STORAGE_KEY = "archivum_xiii_progress";
// Test-only skip control; regular back navigation is available to all players.
const TESTING_ENABLED = true;
const TESTING_MODE = TESTING_ENABLED && new URLSearchParams(window.location.search).get("admin") === "1";

let game = {
    playerId: null,
    chapter: 1,
    completed: [],
    answers: {},
    furthest: 0
};

function normalize(value) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[–—−]/g, "-")
        .replace(/\s/g, "")
        .toUpperCase();
}

function chapterPhases(chapter) {
    if (chapter === 1) return ["intro"];
    if (chapter === 4) return ["intro", "map", "documents", "protocol", "conclusion"];
    if (chapter === 5) return ["intro", "catalog", "reveal", "documents", "protocol", "testimony", "conclusion"];
    if (chapter === 6) return ["intro", "envelope", "epilogue", "closed"];
    return ["intro", "documents", "protocol", "conclusion"];
}

function pagePosition() {
    return game.chapter * 10 + Math.max(0, chapterPhases(game.chapter).indexOf(game.phase || "intro"));
}

function saveProgress() {
    game.furthest = Math.max(Number(game.furthest) || 0, pagePosition());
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
            [1, 2, 3, 4, 5, 6].includes(saved.chapter)) {
            game = saved;
            // Migrate saved progress from the original seven-screen finale.
            if (game.chapter === 6) {
                const phase = {will: "intro", inheritance: "envelope", mystery: "epilogue"}[game.phase];
                if (phase) { game.phase = phase; saveProgress(); }
            }
            game.answers = game.answers || {};
            game.furthest = Math.max(Number(game.furthest) || 0, pagePosition());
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

            <h3 style="color:var(--gold-light);margin-top:24px">O společnosti Societas Arcana</h3>
            <p class="chapter-text">Societas Arcana byla soukromá společnost založená roku 1872 šlechticem Leopoldem von Hartenbergem se sídlem na panství Hartenhof nedaleko Buchlovic.</p>
            <p class="chapter-text">Jejím posláním bylo bezpečné uchovávání historických písemností, závětí, majetkových listin a důvěrné korespondence významných rodin. Během své existence si získala značnou důvěru a její archiv ukrýval množství citlivých informací.</p>
            <p class="chapter-text">Krátce po smrti svého zakladatele byla dne 6. ledna 1897 za nejasných okolností rozpuštěna.</p>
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

            if (!game.completed.includes(1)) game.completed.push(1);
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
                Vyhledejte ve své zásilce:<br>
                A–01 — Novinový výstřižek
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
        renderChapterThree(panel);
    }

    else if (game.chapter === 4) {
        renderChapterFour(panel);
    }

    else if (game.chapter === 5) {
        renderChapterFive(panel);
    }
    else if (game.chapter === 6) {
        renderChapterSix(panel);
    }

    restorePageAnswers(panel);
    appendBackButton(panel);
    appendTestingSkipButton(panel);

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
        game.answers = {};
        game.furthest = 0;

        saveProgress();
        renderChapter();
    });

function renderWelcome() {
    const panel = document.querySelector(".login");
    const loginContent = Array.from(panel.children);
    const welcome = document.createElement("div");
    welcome.innerHTML = `
        <h2>Před zahájením vyšetřování</h2>
        <p class="chapter-text">Čeká Vás interaktivní historická detektivní hra, při níž budete pracovat s obsahem své zásilky a dochovanými archivními záznamy.</p>
        <p class="chapter-text">Připravte si dokumenty a předměty ze zásilky a postupujte podle pokynů digitálního archivu.</p>
        <p class="chapter-text">Vyšetřování můžete kdykoliv přerušit a později v něm pokračovat na stejném zařízení a ve stejném prohlížeči.</p>
        <button id="welcomeNext">Vstoupit do archivu</button>`;
    loginContent.forEach(element => { element.hidden = true; });
    panel.prepend(welcome);
    panel.querySelector(".intro").textContent = "Přístup jest vyhrazen pouze oprávněným příjemcům zásilky. Přístupové označení naleznete na kartičce s QR kódem; heslo jest ukryto v úvodním dopise Matthiase Kellera.";
    const hints = document.createElement("div");
    hints.style.cssText = "text-align:left;margin-top:20px";
    hints.innerHTML = '<div id="loginHints" aria-live="polite"></div><button id="nextLoginHint" type="button" style="background:transparent;color:var(--gold-light)">Vyžádat nápovědu k heslu</button>';
    panel.appendChild(hints);
    hints.hidden = true;
    loginContent.push(hints);
    document.getElementById("welcomeNext").addEventListener("click", () => {
        welcome.remove();
        loginContent.forEach(element => { element.hidden = false; });
        window.scrollTo(0, 0);
    });
    const messages = ["Věnujte zvláštní pozornost zásadám, jež Vám Matthias Keller ve svém dopise zanechal.", "Přečtěte postupně první písmeno každé z uvedených zásad."];
    let count = 0;
    const button = document.getElementById("nextLoginHint");
    button.addEventListener("click", () => {
        count = Math.min(count + 1, messages.length);
        document.getElementById("loginHints").innerHTML = messages.slice(0, count).map((hint, i) => '<p class="chapter-text">Nápověda ' + (i + 1) + ': ' + hint + '</p>').join("");
        button.disabled = count >= messages.length;
        button.textContent = button.disabled ? "Všechny nápovědy zpřístupněny" : "Vyžádat další nápovědu";
    });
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
            '</fieldset><label for="arrivalTime" class="chapter-text" style="font-family:inherit;letter-spacing:0">2. V kolik hodin podle knihy příjezdů skutečně dorazila na panství osoba, kterou jste označili v předchozí otázce?</label>' +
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


// Keep answers separate for each screen, even while reviewing past chapters.
function restorePageAnswers(panel) {
    const key = game.chapter + ":" + (game.phase || "intro");
    const fields = Array.from(panel.querySelectorAll("input, select, textarea"));
    if (!fields.length) return;
    const fieldKey = field => field.type === "radio" ? field.name + ":" + field.value : field.id || field.name;
    const isChoice = field => field.type === "checkbox" || field.type === "radio";
    const saved = (game.answers || {})[key] || {};
    const passed = pagePosition() < game.furthest;
    fields.forEach(field => {
        if (Object.prototype.hasOwnProperty.call(saved, fieldKey(field))) {
            if (isChoice(field)) field.checked = saved[fieldKey(field)];
            else field.value = saved[fieldKey(field)];
        } else if (passed && field.type === "checkbox") {
            field.checked = true;
        }
        if (field.type === "checkbox") field.dispatchEvent(new Event("change"));
    });

    const remember = () => {
        game.answers = game.answers || {};
        game.answers[key] = Object.fromEntries(fields.map(field =>
            [fieldKey(field), isChoice(field) ? field.checked : field.value]));
        saveProgress();
    };
    fields.forEach(field => {
        field.addEventListener("input", remember);
        field.addEventListener("change", remember);
    });

    const form = panel.querySelector("form");
    if (form) {
        if (passed) {
            // A previously passed verification is not required again.
            fields.forEach(field => {
                if (isChoice(field) || field.tagName === "SELECT") field.disabled = true;
                else field.readOnly = true;
            });
            const message = form.querySelector("#message");
            if (message) message.textContent = Object.keys(saved).length
                ? "Ověření již bylo úspěšně dokončeno. Postup je uložen."
                : "Tento krok již byl dokončen. Dříve zadané odpovědi nejsou k dispozici.";
            const next = form.querySelector('button[type="submit"]');
            if (next) {
                next.type = "button";
                next.textContent = "Pokračovat";
                next.addEventListener("click", () => {
                    const phases = chapterPhases(game.chapter);
                    advancePhase(phases[phases.indexOf(game.phase) + 1]);
                });
            }
            // Prevent implicit submission (e.g. Enter) on reviewed forms.
            form.addEventListener("submit", event => {
                event.preventDefault();
                event.stopImmediatePropagation();
            }, true);
        } else {
            // Capture before the verification handler changes the current screen.
            form.addEventListener("submit", remember, true);
        }
    }
}

function appendBackButton(panel) {
    if (game.chapter === 1) return;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "← Zpět";
    button.style.cssText = "margin-top:24px;background:transparent;color:var(--gold-light);border:1px solid var(--border);";
    button.addEventListener("click", () => {
        const phases = chapterPhases(game.chapter);
        const index = phases.indexOf(game.phase || "intro");
        if (index > 0) {
            game.phase = phases[index - 1];
        } else {
            game.chapter -= 1;
            const previous = chapterPhases(game.chapter);
            game.phase = previous[previous.length - 1];
        }
        saveProgress();
        renderChapter();
    });
    panel.appendChild(button);
}

// Stable individual variants: amounts in the four recorded transfers.
function chapterThreeAmounts(playerId) {
    const variants = [
        [2400, 3100, 1800, 4200],
        [2700, 3400, 1900, 4100],
        [2200, 3600, 1700, 4300],
        [2900, 3200, 2100, 4400],
        [2500, 3800, 2000, 4500],
        [3100, 3500, 2200, 4600],
        [2800, 3900, 2400, 4700],
        [3200, 3700, 2300, 4900],
        [3000, 4200, 2600, 4800],
        [3400, 4000, 2700, 5000],
        [3300, 4500, 2800, 5100],
        [3600, 4400, 2900, 5200],
        [3500, 4700, 3100, 5400],
        [3800, 4600, 3200, 5500]
    ];
    const index = Number(playerId.slice(-3)) - 1;
    return variants[index] || variants[0];
}

function archiveDocument(id, name, content) {
    return '<details style="border:1px solid var(--border);margin:12px 0;text-align:left">' +
        '<summary style="cursor:pointer;padding:15px;color:var(--gold-light);font-size:19px">' + id + ' — ' + name + '</summary>' +
        '<article style="background:#e9dec6;color:#493928;padding:15px;line-height:1.45;font-size:18px;overflow-wrap:anywhere">' +
        '<div style="text-align:right;color:#8c302b;font-size:14px">' + id + '</div>' +
        content + '</article></details>';
}

function chapterThreeDocuments() {
    const amounts = chapterThreeAmounts(game.playerId);
    const rows = [
        ["14. 5. 1888", "M–1888/12", "Anton Müller", "Friedrich Adler", "Orná půda u Hartenhofu", amounts[0]],
        ["21. 8. 1889", "M–1889/19", "Franz Neumann", "Josef Richter", "Lesní pozemek", 1600],
        ["9. 9. 1890", "M–1890/31", "Josef Richter", "Friedrich Adler", "Obytný dům s dvorem", amounts[1]],
        ["12. 4. 1891", "M–1891/09", "Anna Schwarzová", "Karl Weber", "Zahrada s ovocným sadem", 950],
        ["17. 3. 1893", "M–1893/08", "Marie Hoffmannová", "Friedrich Adler", "Právo k peněžité pohledávce", amounts[2]],
        ["6. 11. 1893", "M–1893/26", "Emil Fischer", "Viktor Weiss", "Stavební parcela", 1450],
        ["22. 6. 1895", "M–1895/24", "Karl Weber", "Friedrich Adler", "Hospodářská usedlost", amounts[3]],
        ["18. 8. 1896", "M–1896/18", "Anton Müller", "Franz Neumann", "Louka při obecní cestě", 720]
    ];
    return archiveDocument("B–03", "Evidence archivních pečetidel",
        '<div style="text-align:center">SOCIETAS ARCANA</div><h3>EVIDENCE ARCHIVNÍCH PEČETIDEL</h3>' +
        '<table style="width:100%;border-collapse:collapse;font-size:0.9em"><thead><tr><th>Ozn.</th><th>Popis</th><th>Uvedení do užívání</th></tr></thead><tbody>' +
        '<tr><td>01</td><td>Květinový znak společnosti bez číslice</td><td>1872</td></tr>' +
        '<tr><td>02</td><td>Květinový znak společnosti s číslicí 02</td><td>28. prosince 1896</td></tr></tbody></table>' +
        '<h4 style="margin-top:24px;border-top:1px solid #aa9875;padding-top:12px">Ustanovení o evidenčním pečetění listin</h4><p>Každá listina opatřena budiž evidenční pečetí v den svého vyhotovení. Dodatečné opatřování již evidovaných listin novou pečetí jest nepřípustné.</p>' +
        '<h4 style="margin-top:24px;border-top:1px solid #aa9875;padding-top:12px">Záznam o výměně pečetidla ze dne 28. prosince 1896</h4><p>Pečetidlo s označením 02 bylo vyhotoveno a společnosti předáno dne 28. prosince 1896.</p>' +
        '<p>Původní pečetidlo bylo vyřazeno z užívání dne 28. prosince 1896 z důvodu jeho poškození.</p>' +
        '<p>Nové pečetidlo převzal téhož dne Friedrich Adler.</p>') +
        archiveDocument("B–04", "Výpis z evidence majetkových převodů",
            '<div style="text-align:center">SOCIETAS ARCANA</div><h3>VÝPIS Z EVIDENCE MAJETKOVÝCH PŘEVODŮ</h3><p>Období 1888–1896</p><p>Ve výpisu zaznamenány jsou změny v osobách oprávněných k uvedenému majetku dle listin chovaných v archivu. Hodnota uvedená při každé položce značí ocenění převáděného majetku, nikoli výši zaplacené kupní ceny.</p>' +
            rows.map((row, i) => '<section style="border-top:1px solid #aa9875;padding:12px 0">' +
                '<strong>' + row[0] + '</strong> · ' + row[1] +
                '<br>Původní oprávněná osoba: ' + row[2] +
                '<br>Nová oprávněná osoba: ' + row[3] +
                '<br>Předmět převodu: ' + row[4] +
                '<br>Hodnota majetku: ' + row[5].toLocaleString("cs-CZ") + ' zl.</section>').join('') +
            '<p>Veškeré uvedené převody byly zpracovány notářem Friedrichem Adlerem.</p>') +
        archiveDocument("B–05", "Soukromá poznámka Leopolda von Hartenberga",
            '<p style="text-align:right">Dne 19. října 1896</p>' +
            '<p>Při prohlídce majetkových listin shledal jsem několik nesrovnalostí, jež nelze pokládati za pouhou nedbalost.</p>' +
            '<p>Podpisy původních oprávněných osob na některých starších listinách o převodu majetku neodpovídají jejich ověřeným podpisům na dřívějších písemnostech chovaných v našem archivu. Mám důvodné podezření, že dotčený majetek byl převeden bez vědomí a svolení jeho dosavadních držitelů. Povšiml jsem si však jedné zvláštní okolnosti. Ve všech případech, v nichž jsem pojal podezření na padělání podpisů, připadl majetek téže osobě. U ostatních převodů jsem podobných nesrovnalostí neshledal.</p>' +
            '<p>Prozatím nepokládám za vhodné sdělovati svá podezření ostatním členům společnosti.</p><p>O pomoc požádám Kellera.</p><p style="text-align:right"><i>L. von H.</i></p>');
}

function protocolChoices(name, question, choices) {
    return '<fieldset style="border:0;padding:0;text-align:left;margin:20px 0"><legend class="chapter-text">' + question + '</legend>' +
        choices.map((choice, i) => '<label class="confirmation" style="padding:8px 0"><input type="radio" name="' + name + '" value="' + i + '" required><span>' + choice + '</span></label>').join('') +
        '</fieldset>';
}

function renderChapterThree(panel) {
    const heading = chapterTwoHeading("III.", "Dvě závěti");
    if (!game.phase || game.phase === "intro") {
        panel.innerHTML = heading +
            '<p class="chapter-text">Dne 21. prosince 1896, pouhé tři dny před svou smrtí, nechal Leopold von Hartenberg zaznamenat svou poslední vůli.</p>' +
            '<p class="chapter-text">Mezi dochovanými písemnostmi se však nacházejí dvě listiny nesoucí stejné datum a stejné archivní označení. Jejich obsah se v několika zásadních ustanoveních liší.</p>' +
            '<p class="chapter-text">Obě listiny byly nalezeny mezi dokumenty, které Matthias Keller uchovával až do roku 1926.</p>' +
            '<div class="instruction">Vyhledejte ve své zásilce:<br>B–01 a B–02 — Dvě závěti Leopolda von Hartenberga<br>Důkladně obě listiny prozkoumejte.</div>' +
            '<label class="confirmation"><input type="checkbox" id="willsConfirmed"><span>Potvrzuji přečtení dokumentů B–01 a B–02.</span></label>' +
            '<button id="willsNext" disabled>Pokračovat</button>';
        const check = document.getElementById("willsConfirmed");
        const next = document.getElementById("willsNext");
        check.addEventListener("change", () => { next.disabled = !check.checked; });
        next.addEventListener("click", () => {
            if (check.checked) advancePhase("documents");
        });
    } else if (game.phase === "documents") {
        panel.innerHTML = heading +
            '<p class="chapter-text">Mezi dalšími dochovanými písemnostmi se nacházejí archivní záznamy, které mohou pomoci objasnit nesrovnalosti mezi oběma listinami.</p>' +
            chapterThreeDocuments() +
            '<button id="protocol02Next" style="margin-top:16px">Přejít k vyšetřovacímu protokolu</button>';
        document.getElementById("protocol02Next").addEventListener("click", () => advancePhase("protocol"));
    } else if (game.phase === "protocol") {
        panel.innerHTML = heading +
            '<h3 style="color:var(--gold-light)">Vyšetřovací protokol č. 02</h3><p>Pravost poslední vůle</p>' +
            '<form id="protocol02">' +
            protocolChoices("will", "1. Která z dochovaných závětí byla padělána?", ["Dokument B–01", "Dokument B–02"]) +
            '<label for="sealDate" class="chapter-text" style="font-family:inherit;letter-spacing:0">2. Kterého dne bylo uvedeno do užívání pečetidlo použité na padělané závěti?</label>' +
            '<input id="sealDate" type="text" placeholder="DD.MM.RRRR" autocomplete="off" required>' +
            protocolChoices("beneficiary", "3. Která osoba měla z podezřelých majetkových převodů finanční prospěch?", ["Leopold von Hartenberg", "Matthias Keller", "Friedrich Adler", "Viktor Weiss"]) +
            '<label for="transferTotal" class="chapter-text" style="font-family:inherit;letter-spacing:0">4. Jaká byla celková hodnota podezřelých majetkových převodů?</label>' +
            '<input id="transferTotal" type="text" inputmode="numeric" placeholder="Částka ve zlatých" autocomplete="off" required>' +
            '<button type="submit">Ověřit protokol</button><p id="message" role="status"></p></form>' +
            '<div id="protocol02Hints" style="text-align:left;margin-top:20px"></div>' +
            '<button id="nextHint02" type="button" style="background:transparent;color:var(--gold-light)">Vyžádat nápovědu</button>' +
            '<details style="text-align:left;margin-top:16px"><summary style="cursor:pointer;color:var(--gold-light);padding:10px">Znovu prohlédnout písemnosti</summary>' + chapterThreeDocuments() + '</details>';
        const hints = [
            "Věnujte pozornost nejen obsahu obou závětí, ale také jejich archivním pečetím.",
            "Porovnejte datum sepsání závětí s datem uvedení jednotlivých pečetidel do užívání.",
            "V Leopoldově soukromé poznámce hledejte společný znak podezřelých převodů. Sečtěte pouze hodnoty majetku, který připadl tomuto příjemci."
        ];
        const hintButton = document.getElementById("nextHint02");
        function showHints() {
            const count = Math.min(hints.length, Math.max(0, Number(game.hints03) || 0));
            document.getElementById("protocol02Hints").innerHTML = hints.slice(0, count).map((hint, i) =>
                '<p class="chapter-text">Nápověda ' + (i + 1) + ': ' + hint + '</p>').join('');
            hintButton.disabled = count >= hints.length;
            hintButton.textContent = count >= hints.length ? "Všechny nápovědy zpřístupněny" : count ? "Vyžádat další nápovědu" : "Vyžádat nápovědu";
        }
        hintButton.addEventListener("click", () => {
            game.hints03 = Math.min(hints.length, (Number(game.hints03) || 0) + 1);
            saveProgress();
            showHints();
        });
        showHints();
        document.getElementById("protocol02").addEventListener("submit", event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const date = document.getElementById("sealDate").value.replace(/\s/g, "");
            const amount = document.getElementById("transferTotal").value.replace(/\s/g, "");
            const expected = chapterThreeAmounts(game.playerId).reduce((a, b) => a + b, 0);
            if (data.get("will") === "1" && /^28\.12\.1896$/.test(date) &&
                data.get("beneficiary") === "2" && /^\d+$/.test(amount) && Number(amount) === expected) {
                if (!game.completed.includes(3)) game.completed.push(3);
                advancePhase("conclusion");
            } else {
                document.getElementById("message").textContent = "Protokol obsahuje nesrovnalosti. Prozkoumejte písemnosti a zkuste to znovu.";
            }
        });
    } else if (game.phase === "conclusion") {
        panel.innerHTML = heading +
            '<div class="instruction">Vyšetřovací protokol č. 02 ověřen.</div>' +
            '<p class="chapter-text">Dochované dokumenty potvrzují, že Leopoldova poslední vůle byla po jeho smrti pozměněna.</p>' +
            '<p class="chapter-text">Friedrich Adler měl prostřednictvím padělané listiny získat kontrolu nad majetkem a písemnostmi společnosti Societas Arcana.</p>' +
            '<p class="chapter-text">Leopold však již v říjnu roku 1896 pojal podezření, že Adler zneužívá svého postavení. Jedinou osobou, kterou požádal o pomoc, byl Matthias Keller.</p>' +
            '<p class="chapter-text">Dne 27. prosince 1896 Keller za nejasných okolností opustil panství Hartenhof.</p>' +
            '<p class="chapter-text">Společně s ním zmizela také část archivních písemností.</p>' +
            '<p class="chapter-text" style="font-style:italic;text-align:center">Co se archivář snažil zachránit? A kam se vydal?</p>' +
            '<button id="chapterFourNext">Pokračovat do kapitoly IV.</button>';
        document.getElementById("chapterFourNext").addEventListener("click", () => {
            game.chapter = 4;
            advancePhase("intro");
        });
    } else {
        advancePhase("intro");
    }
}


// Working map variants; verify against the final printed C–02 maps before release.
function chapterFourCode(playerId) {
    const variants = [
        "6YSTLXF", "KAXU7W", "4H27TXKP", "MHNGS45",
        "NAL6M4U8", "YVWXL8", "DPHJ5FX9", "5REQ394",
        "RPND3H", "4K7MBP5A", "JB2ZMTU", "DKB6L2",
        "QZUCX7H", "GQJBNAL8"
    ];
    return variants[Number(playerId.slice(-3)) - 1];
}

function chapterFourDocuments() {
    return archiveDocument("C–04", "Záznam o cestovních výdajích",
        '<h3>ZÁZNAM O CESTOVNÍCH VÝDAJÍCH</h3>' +
        '<p>Jméno cestujícího: Matthias Keller<br>Datum: 27. prosince 1896<br>Místo odjezdu: Staré Město u Uherského Hradiště<br>Cílová stanice: Brno</p>' +
        '<p>Zavazadla: jeden cestovní kufr, jedna uzavřená schrána s písemnostmi</p>' +
        '<p>Jízdné uhrazeno z vlastních prostředků cestujícího.</p>') +
        archiveDocument("C–05", "Potvrzení o převzetí do úschovy",
        '<h3>POTVRZENÍ O PŘEVZETÍ DO ÚSCHOVY</h3><p>Brno, dne 28. prosince 1896</p>' +
        '<p>Potvrzuje se tímto, že od pana Matthiase Kellera převzata byla do dočasné úschovy jedna uzavřená schrána obsahující soukromé písemnosti.</p>' +
        '<p>Dle prohlášení vkladatele hrozí uvedeným písemnostem na místě jejich původního uložení nebezpečí zničení.</p>' +
        '<p>Schrána nesmí býti otevřena ani vydána osobě třetí bez výslovného svolení vkladatele.</p>' +
        '<p>Obsah schrány nebyl při převzetí zkoumán.</p><p>Potvrzení vystaveno ve dvojím vyhotovení.</p>');
}

function renderChapterFour(panel) {
    const heading = chapterTwoHeading("IV.", "Zmizelý archivář");
    if (!game.phase || game.phase === "intro") {
        panel.innerHTML = heading +
            '<p class="chapter-text">Dne 27. prosince 1896 opustil Matthias Keller panství Hartenhof, aniž by předem oznámil svůj odchod.</p>' +
            '<p class="chapter-text">Při následné kontrole archivu bylo zjištěno, že část evidovaných písemností se již nenachází na svém původním místě.</p>' +
            '<p class="chapter-text">Friedrich Adler označil Kellerovo jednání za krádež majetku společnosti.</p>' +
            '<p class="chapter-text">Mezi dochovanými materiály se však nachází rukopis archiváře z roku 1926 a historická mapa opatřená zvláštními značkami.</p>' +
            '<p class="chapter-text">Jejich společné prozkoumání by mohlo objasnit okolnosti Kellerova zmizení.</p>' +
            '<div class="instruction">Vyhledejte ve své zásilce:<br>C–01 — Kellerův rukopis<br>C–02 — Historická mapa<br>C–03 — Kovový klíč</div>' +
            '<label class="confirmation"><input type="checkbox" id="mapConfirmed"><span>Dokumenty a klíč mám připraveny.</span></label>' +
            '<button id="mapNext" disabled>Pokračovat</button>';
        const check = document.getElementById("mapConfirmed");
        const next = document.getElementById("mapNext");
        check.addEventListener("change", () => { next.disabled = !check.checked; });
        next.addEventListener("click", () => { if (check.checked) advancePhase("map"); });
    } else if (game.phase === "map") {
        const code = chapterFourCode(game.playerId);
        panel.innerHTML = heading +
            '<h3 style="color:var(--gold-light)">Skryté archivní písemnosti</h3>' +
            '<p class="chapter-text">Prozkoumejte Kellerův rukopis a historickou mapu. Pomocí přiloženého klíče rozluštěte zaznamenanou šifru.</p>' +
            '<form id="mapForm"><label for="mapCode" class="chapter-text" style="font-family:inherit;letter-spacing:0">Výsledný kód</label>' +
            '<input id="mapCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="Zadejte kód">' +
            '<label for="mapCount" class="chapter-text" style="font-family:inherit;letter-spacing:0">Počet přiložení klíče</label>' +
            '<input id="mapCount" type="text" inputmode="numeric" autocomplete="off" required placeholder="Zadejte počet">' +
            '<button type="submit">Ověřit archivní kód</button><p id="message" role="status"></p></form>' +
            '<div id="mapHints" style="text-align:left;margin-top:20px"></div>' +
            '<button id="nextMapHint" type="button" style="background:transparent;color:var(--gold-light)">Vyžádat nápovědu</button>';
        const hints = [
            "Ne každé znamení na mapě je součástí hledané cesty. Pomocí vzdálenosti mezi špičkou klíče a středem jeho srdce vyhledávejte navazující body. Hledejte nejdelší možnou cestu a žádným bodem neprocházejte dvakrát.",
            "Nejdelší možná cesta začíná nebo končí u znaku " + code[0] + ".",
            "Hledaná cesta prochází " + code.length + " body. Počet přiložení klíče: " + (code.length - 1) + "."
        ];
        const hintButton = document.getElementById("nextMapHint");
        function showHints() {
            const count = Math.min(hints.length, Math.max(0, Number(game.hints04) || 0));
            document.getElementById("mapHints").innerHTML = hints.slice(0, count).map((hint, i) =>
                '<p class="chapter-text">Nápověda ' + (i + 1) + ': ' + hint + '</p>').join('');
            hintButton.disabled = count >= hints.length;
            hintButton.textContent = count >= hints.length ? "Všechny nápovědy zpřístupněny" : count ? "Vyžádat další nápovědu" : "Vyžádat nápovědu";
        }
        hintButton.addEventListener("click", () => {
            game.hints04 = Math.min(hints.length, (Number(game.hints04) || 0) + 1);
            saveProgress();
            showHints();
        });
        showHints();
        document.getElementById("mapForm").addEventListener("submit", event => {
            event.preventDefault();
            const entered = normalize(document.getElementById("mapCode").value);
            const count = document.getElementById("mapCount").value.trim();
            if ((entered === code || entered === code.split("").reverse().join("")) &&
                /^\d+$/.test(count) && Number(count) === code.length - 1) {
                advancePhase("documents");
            } else {
                document.getElementById("message").textContent = "Zadané údaje neodpovídají archivnímu záznamu. Zkontrolujte své řešení.";
            }
        });
    } else if (game.phase === "documents") {
        panel.innerHTML = heading +
            '<div class="instruction">Archivní kód ověřen. Písemnosti zpřístupněny.</div>' +
            '<p class="chapter-text">Dochovaly se následující záznamy, které mohou objasnit okolnosti Kellerova zmizení.</p>' +
            chapterFourDocuments() +
            '<button id="protocol03Next" style="margin-top:16px">Přejít k vyšetřovacímu protokolu</button>';
        document.getElementById("protocol03Next").addEventListener("click", () => advancePhase("protocol"));
    } else if (game.phase === "protocol") {
        panel.innerHTML = heading +
            '<h3 style="color:var(--gold-light)">Vyšetřovací protokol č. 03</h3><p>Zmizení archiváře</p>' +
            '<form id="protocol03">' +
            '<label for="kellerCity" class="chapter-text" style="font-family:inherit;letter-spacing:0">1. Do kterého města Matthias Keller odcestoval?</label>' +
            '<input id="kellerCity" type="text" autocomplete="off" placeholder="Název města" required>' +
            '<label for="depositDate" class="chapter-text" style="font-family:inherit;letter-spacing:0">2. Kterého dne byly písemnosti převzaty do úschovy?</label>' +
            '<input id="depositDate" type="text" autocomplete="off" placeholder="DD.MM.RRRR" required>' +
            protocolChoices("motive", "3. Z jakého důvodu Keller odnesl archivní písemnosti?", [
                "Chtěl je prodat a získat finanční prospěch.",
                "Chtěl zničit důkazy o své vlastní činnosti.",
                "Chtěl písemnosti ochránit před jejich zničením.",
                "Jednal na příkaz Friedricha Adlera."
            ]) +
            '<button type="submit">Ověřit protokol</button><p id="message" role="status"></p></form>' +
            '<details style="text-align:left;margin-top:16px"><summary style="cursor:pointer;color:var(--gold-light);padding:10px">Znovu prohlédnout písemnosti</summary>' + chapterFourDocuments() + '</details>';
        document.getElementById("protocol03").addEventListener("submit", event => {
            event.preventDefault();
            const city = normalize(document.getElementById("kellerCity").value);
            const date = document.getElementById("depositDate").value.replace(/\s/g, "");
            const motive = new FormData(event.currentTarget).get("motive");
            if (city === "BRNO" && date === "28.12.1896" && motive === "2") {
                if (!game.completed.includes(4)) game.completed.push(4);
                advancePhase("conclusion");
            } else {
                document.getElementById("message").textContent = "Protokol obsahuje nesrovnalosti. Prozkoumejte písemnosti a zkuste to znovu.";
            }
        });
    } else if (game.phase === "conclusion") {
        panel.innerHTML = heading +
            '<div class="instruction">Vyšetřovací protokol č. 03 ověřen.</div>' +
            '<h3 style="color:var(--gold-light)">Zachráněné písemnosti</h3>' +
            '<p class="chapter-text">Dochované záznamy vrhají na zmizení Matthiase Kellera zcela jiné světlo.</p>' +
            '<p class="chapter-text">Archivář skutečně odnesl část písemností společnosti Societas Arcana. Následujícího dne je však uložil do bezpečné úschovy v Brně.</p>' +
            '<p class="chapter-text">Podle dochovaného potvrzení se snažil písemnosti ochránit před jejich zničením.</p>' +
            '<p class="chapter-text">Co však uzavřená schrána obsahovala? Mezi dochovanými záznamy se objevuje zvláštní označení: Třináctá komnata. Její význam zatím není znám. Mohlo se jednat o místo, kde Keller s Leopoldem ukrývali nejdůležitější písemnosti?</p>' +
            '<p class="chapter-text" style="font-style:italic;text-align:center">Odpověď se ukrývá v samotném archivu společnosti.</p>' +
            '<button id="chapterFiveNext">Pokračovat do kapitoly V.</button>';
        document.getElementById("chapterFiveNext").addEventListener("click", () => {
            game.chapter = 5;
            advancePhase("intro");
        });
    } else {
        advancePhase("intro");
    }
}


function appendTestingSkipButton(panel) {
    if (!TESTING_MODE) return;
    let target;
    if (game.chapter === 4 && game.phase === "map") target = "documents";
    else if (game.chapter === 5 && game.phase === "catalog") target = "reveal";
    else if ([2, 3, 4, 5].includes(game.chapter) && game.phase === "protocol")
        target = game.chapter === 5 ? "testimony" : "conclusion";
    if (!target) return;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "TEST — Přeskočit ověření →";
    button.style.cssText = "margin-top:12px;background:transparent;color:var(--gold-light);border:1px dashed var(--border);";
    button.addEventListener("click", () => {
        if (game.phase === "protocol" && !game.completed.includes(game.chapter))
            game.completed.push(game.chapter);
        advancePhase(target);
    });
    panel.appendChild(button);
}

// Working individual D–02 codes. Verify against the final physical catalogues.
function chapterFiveCode(playerId) {
    return ["R2F4K3P2","H6M7L1S9","F4K3C8S9","H6S9F4T5",
        "P2A6N4F4","F4M7R2T5","R2F4C8H6","T5F4A6S9",
        "H6L1N4R2","S9F4R2C8","P2R2K3T5","C8K3F4S9",
        "A6K3F4T5","A6R2C8T5"][Number(playerId.slice(-3))-1];
}

function chapterFiveFoundation() {
    return '<div style="text-align:center">SOCIETAS ARCANA</div><h3>DŮVĚRNÝ ZÁZNAM</h3><p>Dne 23. října 1896</p>' +
        '<p>Na základě rozhodnutí pana Leopolda von Hartenberga zřizuje se samostatný soubor písemností, jenž nebude zanesen do běžné evidence společnosti.</p>' +
        '<p>Soubor tento ponese označení XIII.</p><p>Přístup k jeho obsahu přísluší výhradně panu Leopoldu von Hartenbergovi a archiváři Matthiasu Kellerovi.</p>' +
        '<p>O existenci souboru nesmí býti zpraven žádný další člen společnosti.</p>' +
        '<p>Pro účely soukromé korespondence budiž soubor označován názvem „Třináctá komnata“.</p>' +
        '<p style="text-align:right"><i>Leopold von Hartenberg<br>Matthias Keller</i></p>';
}

function chapterFiveTestimony() {
    return '<h3>ZÁVĚREČNÉ SVĚDECTVÍ</h3><p>Dne 24. prosince léta Páně 1926</p>' +
        '<p>Po třicet let nesl jsem břímě pravdy, již nebylo možno bez nebezpečí vysloviti.</p>' +
        '<p>Pan Leopold von Hartenberg odhalil na podzim roku 1896 závažné podvody, jichž se po mnohá léta dopouštěl notář Friedrich Adler.</p>' +
        '<p>Na jeho žádost shromáždil jsem písemnosti prokazující pozměňování závětí, neoprávněné převody majetku a další jednání, jež bylo v přímém rozporu s posláním naší společnosti.</p>' +
        '<p>Písemnosti tyto uložili jsme do zvláštního souboru, jejž nazvali jsme Třináctou komnatou.</p>' +
        '<p>V noci ze dne 23. na 24. prosince zaslechl jsem z pracovny pana von Hartenberga prudkou rozmluvu. Hlas pana Adlera poznal jsem bez nejmenších pochybností.</p>' +
        '<p>Krátce nato spatřil jsem jej opouštěti pracovnu.</p>' +
        '<p>Teprve později, když roznesla se zpráva o skonu pana von Hartenberga, pochopil jsem význam toho, čeho jsem byl svědkem.</p>' +
        '<p>Doktor Weiss, jenž dostavil se na panství ještě před nalezením těla, vědomě zatajil skutečné okolnosti úmrtí.</p>' +
        '<p>Po odchodu z panství podařilo se mi prostřednictvím osoby, jejíž jméno z důvodu ochrany její rodiny neuvádím, získati další písemnosti, mezi nimiž nacházela se též pozměněná poslední vůle pana von Hartenberga a soukromá korespondence pana Adlera.</p>' +
        '<p>Od téže osoby dozvěděl jsem se, že Adler po mém odchodu nemohl nalézti původní poslední vůli. Aby se zmocnil správy majetku společnosti, vyhotovil listinu novou. Staré pečetidlo bylo poškozeno a vyřazeno z užívání, a tak užil pečetidla, jež převzal dne 28. prosince. Listinu však opatřil datem původní závěti, čímž zanechal důkaz o jejím padělání.</p>' +
        '<p>Počátkem roku 1897 získal jsem rovněž písemné doznání doktora Viktora Weisse, v němž potvrdil svou účast na zatajení skutečných okolností skonu pana von Hartenberga.</p>' +
        '<p>Z těchto listin vyplynulo, že smrt pana von Hartenberga nebyla dílem náhody.</p>' +
        '<p>Friedrich Adler připravil pana von Hartenberga o život, aby zabránil odhalení své činnosti. Doktor Weiss mu napomohl pravou povahu jeho skonu zatajit.</p>' +
        '<p>Nemaje již důvěry v osoby, jimž byla svěřena správa společnosti, rozhodl jsem se zachrániti alespoň to, co zachrániti bylo možno.</p>' +
        '<p>Ne všechny písemnosti, jež mi pan von Hartenberg svěřil, týkaly se však jeho smrti.</p>' +
        '<p>Jedna z nich obsahovala ustanovení, jehož významu jsem ani po třiceti letech nedokázal plně porozuměti.</p>' +
        '<p>Zavázal jsem se toliko dbáti jeho poslední vůle.</p>' +
        '<p style="text-align:right"><i>Matthias Keller<br>někdejší archivář společnosti Societas Arcana</i></p>';
}

function chapterFiveDocuments() {
    return archiveDocument("D–04", "Soukromá korespondence Friedricha Adlera",
            '<p>Dne 22. prosince 1896</p><p>Vážený doktore,</p>' +
            '<p>dozvěděl jsem se, že Hartenberg hodlá v nejbližších dnech předložiti jisté písemnosti příslušným úřadům.</p>' +
            '<p>Mezi uvedenými písemnostmi nacházejí se rovněž lékařská potvrzení, jež jste na mou žádost vyhotovil, jakož i záznamy o odměnách, které Vám za ně byly vyplaceny.</p>' +
            '<p>Netřeba Vám připomínati, jaké následky by jejich zveřejnění mělo pro nás oba.</p>' +
            '<p>Záležitost nesnese dalšího odkladu. Žádám Vás proto, abyste byl připraven dostaviti se na panství, jakmile Vás k tomu vyzvu.</p>' +
            '<p>Ostatní obstarám sám.</p><p style="text-align:right"><i>F. Adler</i></p>') +
        archiveDocument("D–05", "Soukromý dopis Viktora Weisse",
            '<p>Dne 29. prosince 1896</p><p>Adlere,</p><p>učinil jsem, čeho jste ode mne žádal.</p>' +
            '<p>Ve zprávě o skonu pana von Hartenberga nebylo uvedeno ničeho, co by mohlo zavdati příčinu k dalšímu šetření.</p>' +
            '<p>Nemohu však déle nésti odpovědnost za Vaše jednání.</p>' +
            '<p>Kdybych byl předem věděl, k čemu se odhodláte, nikdy bych nebyl svolil k naší dohodě.</p>' +
            '<p>Kellerův odchod mne naplňuje značnými obavami. Jestliže se mu podařilo zachrániti ony písemnosti, nejsme dosud mimo nebezpečí.</p>' +
            '<p>Žádám Vás, abyste mne napříště do této záležitosti nezatahoval.</p><p style="text-align:right"><i>V. Weiss</i></p>') +
        archiveDocument("D–07", "Soukromé doznání Viktora Weisse",
            '<p>Dne 4. ledna 1897</p><p>Pro případ, že by na mne byla jednou svalena veškerá vina za události na panství Hartenhof, pokládám za nutné zaznamenati skutečný průběh oné záležitosti.</p>' +
            '<p>Friedrich Adler mi po mém příchodu na panství sdělil, že pan Leopold von Hartenberg zemřel jeho přičiněním.</p>' +
            '<p>Při ohledání těla shledal jsem okolnosti, jež jeho slovům odpovídaly.</p>' +
            '<p>Přesto jsem na jeho naléhání označil úmrtí za přirozené, obávaje se, že v opačném případě vyjdou najevo rovněž mé dřívější prohřešky.</p>' +
            '<p>Tímto záznamem nesnažím se zbaviti vlastní odpovědnosti. Chci toliko zabrániti tomu, aby pravda byla jednou obrácena proti mně samotnému.</p>' +
            '<p style="text-align:right"><i>Dr. Viktor Weiss</i></p>');
}

function chapterFiveQuestions() {
    return [
        ["killer","1. Kdo je odpovědný za smrt Leopolda von Hartenberga?",["Friedrich Adler","Viktor Weiss","Matthias Keller","Eleonora von Hartenbergová"],"0"],
        ["conceal","2. Kdo pomohl zatajit skutečné okolnosti Leopoldovy smrti?",["Agnes Bauerová","Matthias Keller","Viktor Weiss","Eleonora von Hartenbergová"],"2"],
        ["motive","3. Jaký byl hlavní motiv vraždy?",["Osobní pomsta vůči Leopoldovi.","Získání panství Hartenhof.","Zabránění odhalení dlouhodobé podvodné činnosti.","Snaha o ukončení činnosti společnosti."],"2"],
        ["escape","4. Proč Matthias Keller opustil panství Hartenhof?",["Aby unikl trestu za vlastní podvody.","Aby ochránil důležité důkazy před zničením.","Aby získal Leopoldův majetek.","Aby pomohl Friedrichu Adlerovi."],"1"],
        ["fund","5. Co ve skutečnosti představovala Třináctá komnata?",["Tajnou místnost v podzemí panství.","Místo, kde byl ukryt Leopoldův majetek.","Utajený archivní fond obsahující důležité důkazy.","Sídlo společnosti Societas Arcana v Brně."],"2"]
    ];
}

function renderChapterFive(panel) {
    const heading = chapterTwoHeading("V.", "Třináctá komnata");
    const paper = (id, body) => '<article style="background:#e9dec6;color:#493928;padding:15px;line-height:1.45;font-size:18px;text-align:left;overflow-wrap:anywhere"><div style="text-align:right;color:#8c302b;font-size:14px">' + id + '</div>' + body + '</article>';
    if (!game.phase || game.phase === "intro") {
        panel.innerHTML = heading +
            '<p class="chapter-text">Matthias Keller zachránil část archivních písemností společnosti Societas Arcana před jejich zničením.</p>' +
            '<p class="chapter-text">Mezi zbývajícími materiály se nachází plán panství Hartenhof a fragment původního archivního katalogu.</p>' +
            '<p class="chapter-text">Jejich společné prozkoumání by mohlo objasnit, kde se záhadná Třináctá komnata nacházela a jaké tajemství Leopold von Hartenberg a Matthias Keller tak pečlivě střežili. Věnujte pozornost také tomu, kolik místností je na plánu zaznamenáno.</p>' +
            '<div class="instruction">Vyhledejte ve své zásilce:<br>D–01 — Plán panství Hartenhof<br>D–02 — Fragment archivního katalogu</div>' +
            '<label class="confirmation"><input type="checkbox" id="catalogConfirmed"><span>Dokumenty mám připraveny.</span></label><button id="catalogNext" disabled>Pokračovat</button>';
        const check = document.getElementById("catalogConfirmed");
        const next = document.getElementById("catalogNext");
        check.addEventListener("change", () => { next.disabled = !check.checked; });
        next.addEventListener("click", () => { if (check.checked) advancePhase("catalog"); });
    } else if (game.phase === "catalog") {
        panel.innerHTML = heading + '<h3 style="color:var(--gold-light)">Archivní katalog</h3>' +
            '<p class="chapter-text">Katalog uložených písemností (D–02) a plán panství (D–01) spolu úzce souvisejí. U každé položky katalogu vyhledejte odpovídající označení na plánu. Spojte získaná označení v pořadí stanoveném katalogem do jediného evidenčního kódu. Ten Vám umožní přístup k dalším archivním písemnostem.</p>' +
            '<form id="catalogForm"><label for="catalogCode">Výsledný evidenční kód</label><input id="catalogCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="Zadejte kód"><button type="submit">Ověřit archivní kód</button><p id="message" role="status"></p></form>' +
            '<div id="catalogHints" style="text-align:left;margin-top:20px"></div><button id="nextCatalogHint" type="button" style="background:transparent;color:var(--gold-light)">Vyžádat nápovědu</button>';
        const hints = ["Římské číslice uvedené v archivním katalogu odpovídají označení jednotlivých místností na plánu panství.","Ke každé uvedené místnosti vyhledejte její dvouznakový evidenční kód.","Spojte čtyři získané kódy v pořadí uvedeném v katalogu. Výsledný kód obsahuje osm znaků."];
        const hintButton = document.getElementById("nextCatalogHint");
        function showHints() {
            const count = Math.min(hints.length, Math.max(0, Number(game.hints05) || 0));
            document.getElementById("catalogHints").innerHTML = hints.slice(0,count).map((hint,i) => '<p class="chapter-text">Nápověda ' + (i+1) + ': ' + hint + '</p>').join('');
            hintButton.disabled = count >= hints.length;
            hintButton.textContent = count >= hints.length ? "Všechny nápovědy zpřístupněny" : count ? "Vyžádat další nápovědu" : "Vyžádat nápovědu";
        }
        hintButton.addEventListener("click", () => {game.hints05 = Math.min(hints.length,(Number(game.hints05)||0)+1);saveProgress();showHints();});
        showHints();
        document.getElementById("catalogForm").addEventListener("submit", event => {
            event.preventDefault();
            if (normalize(document.getElementById("catalogCode").value) === chapterFiveCode(game.playerId)) advancePhase("reveal");
            else document.getElementById("message").textContent = "Zadaný kód neodpovídá archivnímu záznamu. Zkontrolujte své řešení.";
        });
    } else if (game.phase === "reveal") {
        panel.innerHTML = heading + '<div class="instruction">Archivní kód ověřen.</div><h3 style="color:var(--gold-light)">Důvěrná písemnost</h3>' +
            paper("D–03",chapterFiveFoundation()) +
            '<h3 style="color:var(--gold-light)">ARCHIVNÍ FOND XIII</h3><p class="chapter-text">Na plánu je pouze dvanáct očíslovaných místností. Třináctá komnata nebyla místností.</p>' +
            '<p class="chapter-text">Byla utajeným souborem písemností, jehož existenci Leopold a Keller záměrně skryli před ostatními členy společnosti.</p>' +
            '<button id="fundNext">Zpřístupnit obsah fondu XIII</button>';
        document.getElementById("fundNext").addEventListener("click",()=>advancePhase("documents"));
    } else if (game.phase === "documents") {
        panel.innerHTML = heading + '<h3 style="color:var(--gold-light)">Archivní fond XIII</h3><p class="chapter-text">Následující písemnosti byly shromážděny Matthiasem Kellerem. Prozkoumejte jejich obsah a objasněte skutečné okolnosti smrti Leopolda von Hartenberga.</p>' +
            chapterFiveDocuments() + '<button id="protocol04Next" style="margin-top:16px">Přejít k vyšetřovacímu protokolu</button>';
        document.getElementById("protocol04Next").addEventListener("click",()=>advancePhase("protocol"));
    } else if (game.phase === "protocol") {
        const questions = chapterFiveQuestions();
        panel.innerHTML = heading + '<h3 style="color:var(--gold-light)">Vyšetřovací protokol č. 04</h3><p>Závěrečné objasnění případu</p><form id="protocol04">' +
            questions.map(q=>protocolChoices(q[0],q[1],q[2])).join('') +
            '<button type="submit">Ověřit závěrečný protokol</button><p id="message" role="status"></p></form>' +
            '<details style="text-align:left;margin-top:16px"><summary style="cursor:pointer;color:var(--gold-light);padding:10px">Znovu prohlédnout písemnosti</summary>' + archiveDocument("D–03", "Záznam o založení archivního fondu XIII", chapterFiveFoundation()) + chapterFiveDocuments() + '</details>';
        document.getElementById("protocol04").addEventListener("submit",event=>{
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            if (questions.every(q=>data.get(q[0])===q[3])) {
                if (!game.completed.includes(5)) game.completed.push(5);
                advancePhase("testimony");
            } else document.getElementById("message").textContent = "Protokol obsahuje nesrovnalosti. Znovu prozkoumejte dochované písemnosti.";
        });
    } else if (game.phase === "testimony") {
        panel.innerHTML = heading + '<div class="instruction">Vyšetřovací protokol č. 04 ověřen.</div><p class="chapter-text">Nyní Vám může být zpřístupněno závěrečné svědectví archiváře.</p>' +
            paper("D–06",chapterFiveTestimony()) + '<button id="caseNext" style="margin-top:16px">Uzavřít vyšetřování</button>';
        document.getElementById("caseNext").addEventListener("click",()=>advancePhase("conclusion"));
    } else if (game.phase === "conclusion") {
        panel.innerHTML = heading + '<div class="instruction">PŘÍPAD OBJASNĚN</div>' +
            '<p class="chapter-text">Po sto třiceti letech byly skutečné okolnosti smrti Leopolda von Hartenberga konečně objasněny.</p>' +
            '<div style="border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:12px 0;text-align:left"><p><small style="color:var(--gold-light)">PACHATEL</small><br>Friedrich Adler</p><p><small style="color:var(--gold-light)">ZATAJENÍ SKUTEČNÝCH OKOLNOSTÍ ÚMRTÍ</small><br>Viktor Weiss</p><p><small style="color:var(--gold-light)">MOTIV</small><br>Zabránění odhalení dlouhodobé podvodné činnosti.</p></div>' +
            '<p class="chapter-text">Díky Matthiasu Kellerovi nebyly důkazy zničeny a pravda nezůstala navždy zapomenuta.</p><p class="motto">Veritas numquam perit.</p>' +
            '<p class="chapter-text">Mezi zachráněnými písemnostmi se však nachází ještě jedna listina.</p><p class="chapter-text">Listina, jejíž význam nedokázal pochopit ani samotný Matthias Keller.</p>' +
            '<h3 style="color:var(--gold-light)">Je určena právě Vám.</h3><button id="chapterSixNext">Pokračovat do kapitoly VI.</button>';
        document.getElementById("chapterSixNext").addEventListener("click",()=>{game.chapter=6;advancePhase("intro");});
    } else advancePhase("intro");
}


// Obfuscation only: all key components are public. This is not access control.
// Keep clear-text personal data out of the public repository.
function chapterSixMask(key, length) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
    return Array.from({length}, () => {
        h ^= h << 13;
        h ^= h >>> 17;
        h ^= h << 5;
        return h & 65535;
    });
}

function chapterSixName(playerId) {
    const encoded = ["2c25069dc3c7ae1053c7b9695093080907ba97e1a58f2644763b712ec71eec323b8bff89e0ac13bd2560ef94f9f9","51349f938664d1d50bd40a1e385e10d39da2799646c0f8f51b6bb6e2","9d9bf7cd90cfbc6f8ce6db17cff03d14714ff5033c0b","15c9b932f0fba97404a464d02d4e8c83d9721902d76b6123ff02a136","3eccca66d6072eadf2b6d7bcd391a9aeb17c98751b0a96c725ae24c1ddc5","fb47a4a39ece4bd364d4cdb5de5f6a42cef42454a204","58f4cf984c11319a6f92529a650c4dc60d5c525358cd","31bf3c0c0cb860ab43c3b911b48627c9154f145094323745554491e79335","9f27db404b9c7d1f8eb963412a67a376fa75364808b7a8fb","71647a1998c205c35c8ab45661dfc70e0f52874b88bad724c041d95a3db268ebb77e95d0f1fd5580","357e871706bb22125443aa5cc6e12ce2d314594ee607503b58e86835e95f6585062bb1ad","42584c04bae9b280bb8c39278fb65894616f645676331af79be4","a201a2595fd34d67bb1fcc3e37b43a87728d007937229cc9a9d20ef15220","c740b3112abac5f782d0203083fe6d9161c92e7c8cd8da10a84c7cf9"];
    const value = encoded[Number(playerId.slice(-3)) - 1];
    const key = [playerId, PLAYERS[playerId].password, chapterFourCode(playerId), chapterFiveCode(playerId)].join("|");
    const units = value.match(/.{4}/g);
    const mask = chapterSixMask(key, units.length);
    return units.map((unit, i) => String.fromCharCode(parseInt(unit, 16) ^ mask[i])).join("");
}

// Personal epilogues: obfuscated for spoiler avoidance, not private or encrypted access control.
const CHAPTER_SIX_EPILOGUES = [
    "fef9a118bb40a332eb1e871f4792f3357222c6c9cf45b2cae7bc90e828a06ac40d19be307ef33fa56ff6b19a28b06c46e5b77fc9d42637ff7daa98aa6e685b2c1c384c726ce53d6c9a1846c900bef318d8fa32e48045048e36c9c5bc942a528faffdcc9bee15eb6c2cf8d75f4e2bf7f370c781482e15c8cfb25fdcddc073de45dbdc724f7b8d286445f276f27ee9a43c3194418d8ddce10183e0d6b705ba56846ca30fab3e4b09cc50f995dfa9b467f960d48d394b9d598435c5e6e6760a4e204aaf3af4cab3b02c9f4da3bbf698e896b96e99e1b72dd9f1949f98d2a4a9a6fa0c4a977ce560daac1ab91cb6485044e1c92b9f2d4754d19c32ab900e0fa1d6498802be1be1150cf5c95602f946fadb822c366c429c8d7e5a857fe6b555e4fed79bc5ab3990e7539ffebb476b1e433f9709fd8bc535df054c4ed52ae7723b47b5d8e3f92848ef4fc49473126d098a02a02d8912b682221cfe5cf9bce791b05a2943fbb6a87efd86e1c1da5c9533f22a77e50845a6abdf902008266d7352c5990dda8937018f3fa907b656cae3234c01cc093df4a3d814f1c80fd0382c4da9a14d93ca0d1810ee24e4346887250ab8ae0f486309960f2e74302fb47b33d977b1c46b9f507bdae6116e016f8d95abc133decb80546166a799dccbe0c414c2ec3d53ee939bd61279569f01925a684afb3337fcf7a8b28312081dc9ea0b45e9adc1acef3b830d8969d97691e52fc9ea831f540a0214e368302d8047b8d4fdcfd0d40249420176188f7c341d9a70f8b8a90e97a1eaec620e11a7c4adc0190e0dc6ce3a02dad86541c4e9cec2f659e5fee6030783c66681c161a72c87c0432fd47ba002344300894bdd412be3a62915c074b6e64cc695e3178d9e0dd086254797355e632f048e5eac9bb359cc493063f5b91d0ac8b59c29cfcad4fd20d9497b959b0435c549c75a9e53fac8428c2c7ce0f117d953cf5599f2a9b24a8dd99acb4cc25e221b9c775dd08d9c16f359cabceee8960f6fe958f240e6e9e037d3c24da83a7e1860aefd18ceb9aa4fe2ecb357022c1be315e0d7d888da6dcbb6bbb3625abc8aacb330884128989d307d85905ecac1148d142a5cbcf0cecf3ef6d0729850ccc205b519c553236e4cad6af20343b0bdc105ffcd9f2c3648967fa1701c476b27591875fbac4ad6fb368d834e0e929697009673cdf40a70be32e3807e841e27bef3716960e5e7be5d60e2beb22a96011475191dcf038d108f842ce658e9aa4dbc6b486ce30cf79bb8e4dfe8dfbf6e8fd6ab8f5c540727ca203e332edb5bc197fe97a8691c207ad1483d2df9285a2fdf174115febf13fa8827b1ed251a0b0d48c318018a58033db165fe30bccd289b00bfed24719fa10abdff89304fdb449ddfc40b402cfba00b9015b1dc205260d27e904218c690c7317b1ae0c195d9fa5bb52d57ea3e746b4009859a92392ba84ddda6950f0061fef24d2307d468e4413743bd1cea1ec12fada1ff58b12cc26c5c0c9e2feecda02c1951f4695450af1c9de5141917d50e058e04a22c6f62df0b531e462361173431f633b21c92ad1f047bed5fdfde86fec36aada767c0596f86cf0692576ca79d6e9109151170025144865df53af51e1a5e99a35bf68e80ef542c3558f2f15908b0d72a7fdf67fdd7f3908abb7265562b0c9cbe49bdd33b00b8cb04418d2528702d7d211af5f25179b9ec0a892c82ef6e2661c8c82a2f6e8a2a7b65c36bef47b9ef7aff17c58e796cc890d2de15bbd8c2a131cbc02227cce45b09c4c87f4e6ff3bddbff980239fed33e133ab906ee7d75c59e3d38946c839c4521ce16343e0f5b268b28bc6b94ae096a9fb60db72a37defa1eb707aabe32138e7ca5177274cac68d9d91dbb928625cda6d2ebf7241ce5e5d435413f082c2bd010b767c4eeb889f2090af0b94c2aa2b25d80b71f32679a8b44d5c233fd34dce156cab1e29f915a3d34ee4a2a73d1d360b0a701937cbeef6a65060a75c3d7bb04d86da95348033b69725d908e57ea4ca64683a1087cfea3971172230dc6099c076d41b996690460b440f6b9fa21d4f53c9ea1dbdead27ff02c6663f3e8e2310cc299bb86537b0fa940b53e852c155439897970838a3b164a2a1066448c1fd5e7891c4349a00810392e85b849f084b3094228fe8cddd2e2f629004fd21f8a3876a273ef74c35a20215bb4b8ef75905823a39db3300dfbba90287be5bce1428b6b4edec34ba27787bedb720fa4fcd71cd45650650a5376017be641cc7df2c054eb3c807223e4c3b9e44a253ff07eab87407cc95a387a502434f32875df4b90b5e62bcbb3ee8f1d6308f882ab7bc44927bfacd2bd82ac774a3370b63450787ba5c8eb1d6acef7043022f05595f8bad9312978563119f00c0cd659d443fc3324485847b26ef2366ca564f0826b4ef05d3ba3e206732853e43778ff168f97515c72447dfd5c345f8cb221e182f663fe35a50489add3e3e7b99cbded9983ca36023213419f0d833dbbee8e371bb94beec00d7e73fa504d30ef95a1e684c7fcd77a108c04b8de8d8434a3b22e2774be25dc500184f7f1ed18092457163c6840c05f3b739ac57da58c23a846927b6f875affc1c6bd2a93f3435c93f65efbe2ee2fc019608e05b4c80d7b6e53a1555d0ccb1b36255c21799f1cdf1ea0cb89568f6f3cdcb24fc93d2ff65c80e8d44ad929f02fd6b93c241c3db6b882da9bb4a4aefc15f0adc99a8728975900c1439fc913129889df3f944fa8431ca75b360deb2f7b2ffb5b35206ba61771381972014db20d30c345abee8fa9f475230b15faee89613595fd6e819e4f98345e54632941dad069f095439586cf4754a5405193755f933cc7e4392393d3325ee4bc0a2b901c7981a442345f6436d4b356e7a460590d6cd8061cb299e375765a5aa89b5bc05faa3d231685cef1ac0bc0a923128856a0bae3b0f1db528be58864e76f97f79da2755be1ca25efefa4ae0b40aebc84c1581ea6078b0cd5b13672fb01846a55534ac65fde085c9181d8d9cf9c998c0bee8178047236a367438171f10ad71c02b42db19eadb8340547fc8ab008d6dd6c8ce52004199ad1e00461ed61bebafd1844cccd5abb00ee0be8df626eb7d0aad881ef06d325d783868b82e98e58b57de9cc46a5fb00b370df1fb45d73f1010b7721ebd035f18d5c4adf0bf08cfbfba87546b1317a18535f2903462da055afa0dbd5d7285149e52337aff5d731fb4239d6e66c8d028e5259ff7c74e7839f78fd8e242efd7f8d2952dfffd1505aa4c3bdaf38ead5ac240706dd170ee79fa20710114d73938fca622d1abca56dcaa763d7279abc09a150b5a41509a6a7cc051e553243d4a9d6e162f23a559ed79bc32db3d82b8a1db28cb6cde2594f9b27cbf7e8fb8b3750fb1e6abd9cc9e8a096bc79080dd9736da1fa14a3781d3ae496b1b2496c241e8286bc0efc0541e75e3dff074f87c8562b24adaae6df0453c6875c3c62377f746f79919394b39ad1f1f410c3c510f9e7ca7bdbdb65765c5ebb1f0a0acb1ace47027da8246b9b3957d79bbb0ec708bc31b79537b8ea236cfddffc2176edd64bb2e2a5382f860d99f88df27859662454f89c85e16aea7d4578b18ebd18d1a74773862edbeb3529343d350d8b93200303871293408a322fce74f849d41f23a8abd49604d96bab4ea91c20faaf7882e493d7258a70f76151eb69e11af2ab2dcf44233b73d908906a44fe3a58ca9bb1a8531a1147434ac80766270ea6efeef1e7f35ff167c010d0f3724c1dc46fa67935d3983e6759fac9fe91dbc9178ce4c5270e62db4ee93e7cc2ff751db636b9d238adcacec8558f33e67e659c6439ddc50947455b0c75ade6dfed48091c0eb8ee652a74d00d65432f227fba5bba09a2b2f326d4a7458927cc18b73d63da37cec17c919cdd90be02890b29ea971968dec6dd155ae2491e1dd5e14f985142ac6195f826045a515a1858676d2146ce3b70cd4854e772f5955cc420400807992d94ad7f5006a43b875cace9f2109ed0230afa5770718eb14540927d71114599391180690c159b7d268f8d426dd6935f69ba7e0868cd08468845d866e54a63a7ad906e588b8aab3b96a06f6fbc972b3763399cdb1bd5446e387e2b52154fe8731b11d0d86b0785c1b05b2e21f462adc9a4f9865d3b4282b02f3aee108795c571d1ad2942259fd6591cf34b7ec45e74490083e892a667cb849179695606201ce0a70132728515c7db84fa1eb0b8e208dac6488170fdb0bd30cab1ad34dd7eb2df0da6215e96e7f4d9784ecffeddc8d06c23d7441a35900482a4acb4211096831d040170079c60a3171380ac3df1b5481853ff67c5e5951296f0065fabad83a249f7803374601eacfee79202bbcff00e85c5c6b5f915b9b2c6f630aef14fc6602a86616ed9905d87ded6c9fd8c9e770c024642df9b0a5a96345cbb2fb083ccac8ef1f96c1ec1f7ef63bd20ae2e7b601cb94789636e463272899ae50ee7f8c97925b94f733446859aa13095be7270608cbd0c7eb0bc5764cf2c43b85fd8d959957f495fd493d6a65d5dd61799b8befa02e205f3812c46a2cef874ec6ecedbc58dbb240b0e1ab7229ced125a5c76e679c5eeae84bdbc449f626a96fecc3e9bd9afdc4ac0bb80c618d38fb95a7747f992513c3210362de1e60fb3b054e3bf1d9d75152a8449333ee39f96556d821dab5c96acadc41755ed12a6a120736c6697f6829fd26c8966edba65d31f27c4288c9860784ae9d6c91188624b6569f290c3066d3559dcbde93cf5b078e856a9a65c2aeb9f6df674479c969743c211f4be7a2cbd4356c95c6e676bcd53778e0ef23cf7ee21cb9b464187d878fdc378e05eebb3f11139c7ce95aa565c187b71270dc6e2ca4c0266bcf3ca137d99595df854302f09d6529090912f9c7ee77318c21e9057864648d7f3a9b94571f0fb028bd36076fca50b5de55bcf36e80477307360d39dbafefe698cbdc1d033298495208b81bbd61f6af2a8187c5cce370ffd9705a85ba3377f9853a7e8a3375d018cee2dae1aaf818153a03f9c4ad9929512ce0949f13c11bfc1646e914b40697e9fccfe094d8f242ff89b1fe2f7309d2cd77dfc6bf43fcb03cd88b81f04ed067c6290b35ca15140329a45b2e27dbc6bb8585b44aee9cdabee7376a808c5b3eef8ba9f1c8ecdaccb3940cb1d46590dc25d0b3a0f4b00b362d3764a80ff6213da31405f035acb117a2f3872e2dfc6f3be3ef2a8585ba95ee19b40257792b19b89202e337e6e4e0f65bb0959a1baa1d25fc28b97c7153ca72dc072359e741b2039ffb675bcaca7366054ae226508da32e826bd7e5f27610a2cf5eb85513fc80460c1f7cf52fa46ebe340bfacd76b50b261da116d95c593558cd2ab3b687804c0c9811d3316517c675b256e16d281be454e1b90e8e5bf9cfdd803f6d9d5600d90a249107d4e5767da5aa8d74a49bf4a2c4c248a5bf5077c7666cb08b059eac465860be6c1252896f389694613d5d358e4a7c57cc7d2d1848a1a9bab6c25ea31dce042fd4acc70032bb4e3faa9b6d6f3",
    "d1680f4c66f78bbe2921663fb57b69f3a94acd48527a9c6d19aaa4e062ab3f2c366de611ebb5f870dc059a0e971ed190d0d2321b974ae6e593faadd00fd63d974633ff497bc083abf25e8e4e9734f7c5166558b5946f48303e1f4f0e2caa65fadb8bc8ddfb44d61ebf3cb8d120868e77b42815036c0ec483af9d6f0c21db479922e228dd49edcbc9b359e0cf4cdf5d0e21dcb5bc5affc2cdd74ff72212d81cb17148d2d708246e545b44fa7cca62b5e5a060cc1dfcc0ee39c476592537c0fdfec01a4f86b9f40c75910aeaefec3651daddfd0dcc90b6ecbb2a718539a6b583363cc7844803b58bd8cd4642b474d5ac2eba2671f287b41afef37ce13bebec14f686c64279ed9e41335c4f73c131587aadd957ffd81bf738082cde45b9a819445f07c08eb243d61bf419aed832c32aa0f6ec0ec9d3dba163a76f3aa25131769a2fb2363a363dcf113cc4617d49a4cad0f0211cf152273369038ed28f19e3038226086ded4a99b557089435dc58c0b378972da632d2a02b239a6af5ecb28dfd15a5ec3801b1371cc7c2d9d3337d050bbcc5a0d836705b607096d0f51399807fd66479b1d339eff1ca8e3446196c54b52322c76e6579f9bf7aaaab929d47736daf27529b155ddd1c807d794611c52c2410c954cf2d34da0db384a3461bd7145685b6b4eaed74c103ccfd59a776293858621f614796aac84e7c19dd7728dd7318e84c0d10f469dade37b36ea846e704a16efa20ab586f47b63af3ea74f63e27b7b29eb1c862715023ca7d013b75714fb2ea54b40fad5b38bfc1dc8c90dc289525164a49567f460942d2928c3d159a23367e10c45dd80537b657135f6483ed66a75b32ed7f8e4d05489dd26b4709014e3f6a7c66b9d3dc099bd0f42c8f7e961ae9b35efaaa3433222cfe1439cf4bd6424817cb51ef1a74d98869e593bfe9aa95447af843c548dea5ea020e94fdc3bd4ffb8e35cd995b14ba7cc82bf83079679882edeef4b57c768512c1833a9acc4896902da4e5d0ed2b32b0548c03d6ecd52fca638fec084173a4d5f0106c53e947effa345ff6605d4671581e6adad03c7cfab592bc5285d2b237f3626829862bb482ba342f85e99a8315e18921f5d2e934d7db47e4b38711311b1ca3fff74ffa1a1257843172311e155b4d554881cd8922a63aef0c7f25a0d9a01eee6d6dd580cadaf8650dcde690b47de914b00522bbb3d3e41ddff46a27d95e7ba3fd0950144ec03619dc8d1ffc2ef399f1556ff3eefc23b9ed113c7c71cacd9e4a45ebd5b721b534e2929e1fe6dee59347cd21e8090b652069b7ac0c72052e7419d90b0fadb4265d3258e4114f999f06e0946cf68a1182a34b3580b505e861cd86fd2393a760bd7574324b746d3a356041b31bd196ed93eb68da6b7ccb9565655862b040b0fba3246bbd3fb931a888ed826013afd516ad968e965d0cd8bb5b0da9f9cb94d2fba15a8ded271854456f1a3bbab684006e760722b1e8e5b0edc0bfea569210cd868ded0104d16ddab6d65ba1e0c2549c210d65ed4539c2099f26ac3983c5fcb69d17399bd79e5f42a8796b925881f2f248793244063b9fc9c14722bd1021a8b5827c05b28282a9f401d75f2387853b289d6cc46759f61786963f74ad46b844ae0e77bb9d124cdb454b0daf080bd5acd0c0c3476da0bad5ceb3c788c4b8011e001a18996c9ac7f4be5526a144401abc32f656b2e0b0a7dcda68bfed87736afd8b8cb864efb6c1ea5864d0ce66ab888526f123b7e05ea91ba2d3086f72fc68e3e0fcc3dc6d505c3bf4d99411b868762a23d8ec9db663d49e9cef474d87a400ed461bb113b15d6202141d143f17a47c360d074c451aa6df300e1264420fb32eca502a80b165a94b64e90f8009dda0ff759d568c0946733d3c68a676c655bc659dfb5232a5b2cc13f6f62212f7cb6c1613495c55e90201a9861ff0ecc60aaa8f2e47c028e0263c5e25ab5fcf1e95c0023f2b41562c6de79f736546d49ade546499d4cb66af905a8fa144d9c36bb28a0d8be9af483af2dece4dd8c44541db7d8909c16fdc8c960f4b5ad002a8a882cb366fc45d3c0696c5086a00172691421fc0ec0517f6102dc45c95cac896a6ca1bc4d7de4a5e8b2d51c9c62f79d8bd59a6c88b26ea5ef7a6b520f4092dd7c8be71025d32c98148e17707296ef919198dbdfe4506ce16c70062842761e8c009a58c691e74171d679b04fd2fc2a64d8b4f6e4cd05918c5886a4ec121109987e6e952b5c19065c4437b5b22bb1a3ef34e71ea6ebc44e425e31f77ae7c9384d06204090412d6e1dfd1826e240dfad83d59bc0f9a9ebd0ed6705449b01ef0456200745483f07aeebb1d5df4953703569ef534e7976819af862353ab16359c4563f37c79980aa5338932e57ec3a9a609019d1f076e44eda940c529886384dded641b8d31b75d25fbdcd66a13d9b1c97264d91e2874342eb206987861f6da950ea9f2f1831e5a030c5d208cda01ea7fcdc5910a9a674f62be8461d9c5d9a5453efcf1c13d09a5b953f1fa3a922ec1dbe04e63aeaab304d331e87b349840c5a1f4845205f1034e35307d35d9bd508427d73a1a2e752c46f6e783e8177e39908f8d0a474eedf3751084fb84afae2b42af011d186699c37080ba0dc525c0a64430c3b4c817474affe862f495c0339e4f8b25c5a82db473cdec508c93dec674ac4b515016afec0406c22082de1ba6de339a7a580cea03f7700168078ef67ff95e2529c97275b183d76695731e19251fd98260b6d45edc7ec7380cf3c927aee0852c1842b8be7071b498240bc4fd1ebbd2ffd1855d0a5f91687c8cccba0527e57e53d8e522438ddabc33faf4f508d2aa480ef6823fb9e328c68c7187db7fcac0750fa112ead9dc44161c71e12e15e4497ea5f6636e930cc61a7e20c12ed7017bf314884c3d9c201b8bebdff2f2626d3aa6b7b54bc9e0abd1f7d5a507b23115a63307075b7bb9b37fb19fd4453afe381436cebbdb19f4408977ed26ced2e80e0c45ed25d5e3e8ef999d70b6f89fb70e0487b23c39d7c21d11e84732d673dc84334bebca15b06588fd0415a03651ca5f679c3ab01759656243ffe969c28c58ac3f4e23eeba37c79e225b4acd395e8c4326b8cc1c66f5f6e20d2f0ef972e4c63d93247d2f11107fb56a706f57b27a18516da993dc44f2eb5d775da6792882a35c689e45ba55f2a9551fdbcbc1bf70eadb6f4738f6c59a0497dd29ac58a32b847b54007d2892936568bc06dd53cfeee976dd26f36980744e6d8a87f581f7366bb7220fe326358538bc55dc3d268f816b4cd49a5dc4766b77bbf5a1aa772e671f0e7384b6b3754792ac946a12a0a5d7f1c22f5b62890bedce27ddec40dbaa14b0de16c657531284aed2646371649a5b511b231b1a2193e3ad8a4ce4c6379b9f516b50f4d9a2a5419507e10add288b3d061fb6d49ddd66e464c8040b72b0fcc3e6ca89fa13b5318e83357b69f3e99521bc5205e1d79a74fa8be1c5390902c4ace651742279d0cf6b8bfe4f2b33ed707e733494150495dbdf35651f9dca345942dbf5a98700b247eecd22e3123145c76fe33284eb7b7c79de9d9937f4b535d56f13fdda683c9bfd5da4603f9ad2b09fa3caa4f5014c8f994a4b861921b66476888e755ab7780ca4090c0b489997e5af1ab2dc09c6a143a296472da754a2898ae73650ff98638aafd0e7c99a99bdc22986f563a75fb72699413fba4dbd7a9e6a047629e56be7746a189a4e709a733a5bff813e1b4b90a2be7c5fa276106a4b5623bebb69253522766f52fcaa42edd6fac25f8b9d299a6fc7a41b596b2e50dd41b1f0d390f49650c3764137ce42e681518525f5a1413d131349871cd662c69ced1e9562849e3780ebcb0b98b1b3c3cf64f0f778873d448865ec81d7d71031947c787e04219447e5bce6102968290347b0c33048aeaf4d883ab8e5424fa4279ef9063ec9272e8cb1704126b8293a1e74aaad27a4c64f560bfd8150cffc5f27c88feed9c2f6549fd8c14492802199f084ec1c456677e71ba5772e91879585f9eccffa54af91e117cc64b1dcc7945bc012919af4d3ef30390c9303e468cf5c254ded35c28660d015c84c3db1c2647ec7562d6012966edd4077cc951d5439cd89270fbc5f585c61a12a36a580ba08fcc18bd2429d42084ca45191d3a442b12507303eaeaecb83df65dfc4abd16db5322e74873efc1ca8d001053e0524688b5d7da8701be8dc51de88b94d547ddd7602d31719798990c440061d20c1755f7c9df3d3807aba1880e892d5d9ed6e61479902e25fd8f0821cc1b2401150c8a19a2de0601f686fe11453b77b6adcbb1f10551ec11d1c4b6e69823545a3fc1c014c7b283b513839f07488cbfb4d32aa7d73ead70d0c31a8880cf81e84f2758147ae7b8cf1412f4ae9dc2f5d3d0afc48781d63ceeb0583033b18aff555c608bcf5a2b420882081f193a06a92fcdc2c806b6abe6fddae6f06a31b269c2c64ba01fdd363e0d7427a993e36493e59b1dbe7ece79af313b6b873a0c868d1d688f1626847a2be7db8909eda352caa80f9965846960d797371f7201a6119a4a311a66b547c49d5a98f860d0d924850ed632dfc5c9c3063121e6b3291fd4eab0561d3535b2930a2aef6331d3352be7b531e629d89d456e6fda9c45714812e4a2a1b7e5e9f2f3591e81ce5b93206865400b5b3564e0efba175c1692db33fe1994420d3b0e4f290a488c30648260cce056486ff65eb565e96a78bda644a7a8e5135806a6cb78d2140aecbc3fcb6f327b50e79f1eb4c3b19a5c918ecd23a661da322f43f3b343f4fa3271448c0da585efafc698e4772ae3e1a7abc7a5ff93ea127822ec5a5714a87a869f261aa03fccc2d2996658d07a207b6339e78560124f6f10eec8b2176e69aa93766aad6e0b8184d09739f69c699ed935a07e1dcf05ac18d95550770934b8f4a96709d80da7efeef0cdf932ec063c959678b636a7d7d4a87026a5ea35809c8437ac266265be71f7b4e3d2038e63482ae01af67014d218c8466f38959a93e0400f68d7b899073ae1f2390f4f337ebe4cc243187ffb67bfea53272b4d3de596f4bb34ef0c10b93d3061332f69e1278c4006bbf0ba9506a0ae5cbe3d375ff92c5605b73f27a5cba84aac05dcc3fdae78bcd7c61d1133ca4d882b47ecbea1e8406c981659e2da3237ca51c5a66e22e0082f453dc82e9779ac0c91eafb6e3ef900bc5d8d8aa8024f86a5892b71a9c4c7a8968cccae85fea811f478703cadc735b24cae2d30eae050eae694798b753a27ae578a3992035e78701bdfa3de56788412697156e97a706a986f45e71a7588b9626e57c68825adca61621551d58f811e2dac3ad98054b6c4ca25cb73d09ccaaa933162634b407decaceca91415f867730494272297af69b2071cfe07e42bdf39c0e93d4bf9001372e7106b5b6cd0bda7c41c3939f5e4c266e34bf9d93fb19166c3fb9f569b4a15196d5f097925767a7a0f0a7fd1d4b208eaacb6ddd8f3f61f5743d4f9f68944ee5c43b0169fa882b94fef901ec5d02850f731eba70d81d721c1a39ce4988c96185ef14a79091c9d1d5a1bab31d3e3d8ec4df05d93ce66c2f1a4b0f60f5afc5d3883e2ebfb1c14dc111add8db827570ad87d64956d599d922866c4c7954defaef6dbd89210c8e39446fa5909e064722291aee59c1069e266a3b3e3fb9d803188a56fd496f47b95aee01581919913fdd54f3f45f81de2b950a9e2bdc8cf39bccb8ddcb43c9515cd4b317d2de74bcb2c8346aeeaf4fec7735b9d91221343cfda44fc3e00098b1d63c1f5c439cb921505da96c86b3ab92dfa15d8032e13b2ca5b819a92e9346836e7c246f3503663e120f95cc5336d6894dc98cb9107bafdb2554f9ddf833d221948f285989a01e48f8db9cc34a034186be822e61a393f2bdd5d3b9b4cf904ddf41c41dcb1a70bf566aa81d7f40fc797d843cdbe716a75c4807bf4fad990e15bbbcea556268df29263c9c0542c8ddf7f48c031eb49be13131b21511cd28ea965d7a4d6a07058fd4f9da18fb1fa454cd5a6017fcb43c82d6ff7e13862da770bf0c4e4b806a5834c3366877daca7648cafe4870954f9fdfef56f79547c72ce410349225356ab07fc84640c5de65b094f218afe574b40e072a3851ba001c7a58d86e421c000b4db156a98f97068e0330defb12e966a2c61151395c16e96f4ed3cc9f677fc24e75eee7b4fb8d393a8c480bcb4d00408b08e45541429b0b10654da66736646fdd08a1d2c381e287cd0ad6f6054c3ce87a94cd9d7fdcc50610d293d5f2da7487811c4f3432fd259631354bcabf803a54fd08b5c10498f1d41f683731c4177274cb24e46953863622cabe700d823673872b7bd1b98670084179b697d7c97f89343f41d8895d4c16a8f3469a96855bd33fe32edfe1ee373ba176863e1d275782c0f25d1785c7683a72d4c0ad410702c9031005658a0afb510919a93524539e4ec519734285cbe8bca6f9b90ea7c5e29be8300863",
    "95297740d40764d32fe5271c7075c3ccfa0ed9db700d98f77260e93b7efdfe24459a934ce12c8ab3570c4b1254b7a4887c961b3f7f6756aee75f0ccc625fe44e58e75cd307cd2c8f018af58f0aa6d8ad3e0bbec7e27c0c087f7103caad7b893d0f6c2061c52834caa809e39e14f41f43bc2720b6df5200eff3139627915ef7a9539b4f516f6bf56f64ed8038ebb493bc23117bab46542be66b70c5f80edc333f6c3cd10f0dc07831db0885f2521befeda28bc5c09839e94f34fb455833558c0a0493bdb74135780fcdce450c15e2ceb185e63ad7124bb74ed14674af46082ed249b98b7bd5aaa20b1f769c06b67035bfcd76051020e634684bc931350e0bd5313cf444a313ba01dc0a78636e81564fa8a0305852a45c9ac41ecdafc4a90c20f21ece8cc2f2a9bd5149073f23c9d802da9e010b59476fa186b145dcc507e1848fd96860eabbcc1aa82f44bdabb8c3ca01ceff9aa7dc41259fd2794b88124d6d3a0de11ea38e09f2dce89756d8089c7d4771ac43b51315434f69676b1f79d628b5582fdcfb7a3478efd537c40ba663d92aa6205e6b015f880be419345c2bde0babd8f9b5872ecab6a2d1a247dbf0a6b97cac361c73b3633d7a2797ba905b00719b3bbe297f51352addc6fc4a5958689b187e2c26ef5558cfbf813000b7c70aaf2bc1e65b60c828c5dd7333039d738d68e020d504b1dc60896d55b6bc82beba66230a7987c5d46a5485a3e3176f1e850eac40270b75cc5004cff683eb035eb92096dceca8391c022342de8055dc787da31ad6b97374afe8d450bff51357647410777d9e752297f69b87918f610a3f6b74bbc9f0f1d09aac0b2dabbf319b9b1041ad2b7d0b3737d07fab7d2007b3fa2e90e9778dd97d3ac9304613dfdb5f329b072e510039101ae39a6ab1ff0dad9bfc24c128119029ad1d329d178bd0a45190819b38365171819cbcb1173e850d5079bd390a82c1606c86ab42f291c706b42ee12b7473f634abb1b83552f08e0b2e83e7a5f6e5610b287dcd38c42519ecbe1ebe6bc4e6f4830f8031cf7f9f071e0bf6185cd8631cb127dc5ebf1be166036c9b4f3389b30e6efaab55728d0d439289a99152b6cb79fe1805abe276933862c253cfd29f7ae5fc8cbea3da058723817d3d36c927eab085ddb060045efe9da2a5c210db9802a3f3534379fe7d278cd40bfa1ce11523f1d9a5f4c968777b044433099e2b9e2a57616e634fcb115db5cc56974bffd9f3d6e4cfd4aad08cf75ac6c18046791dd9c928b1a6a74c5aeaf54167e7835a09fce1528107dbbfc185d9343a01f03de8cc56b025122e216b94af35028fed649698d2d39439636f3fabd1764537878fc85c1e62d85849c20dd66e31ccad93c941df13654c7c44cc79536586922e17e916355e1873f079ebdc838c881062753f95a6d93e9ae0a01b2977d7fd931ec02b97c08b35d8d7ae108af9af5ef16f23fef582c06e6343bf09248313666eb0aa8d547e449c0369d974af421f79162da63474e99383db7ba47544f2c51c6d3283324df448de5b897939682185aff176b10202c12821c2183e1d68128d3d42ad27ebb94ac93b03edb2347dac6e635a17e53c21d7a2b87a77567efe390da5b71d76c99aec5c9008f67fdcc44170dae725e0644a4ba0332e82fa8823b8c26fef08a68f1e609fad7f034374e1d3f60cb816f83f5816ac4126ddf69f5806fa4569a03d71201db95e2c3c12bb56025493a9c40e0ca467c21d87dfd8ae4dfe77facf4e6bb3dbd6c986fe2d234496896b2de92eaafb888bbc3934e91912be399c5bafe52d9606f54950df639c1d6781b582c11986835271d577f2f4a9eba4a90980f192d1f3d4f12c07296671d709db15faf28a3d7a0be29d830d2049935ebf3d1f937b9bc25a778f797fa8307c8809c064477a31a1fae5af2fe24f2cc63d093e41a62972b33a2f9c5db036864d9565b65bd44d7bb50327d8b7c9d3ef1562c6983aca163d72eed9d4ea05150129a1c1e577ad75c9c86a7b03c767b7d61049ab2984b1650a775455103b461ca79129245892dff8d44cab9623204341712be5a212026c1fa72b7ada6a962124cd66d56fcd94f07c6da7278d993a503ec85fac1e3e1de147aee6fd7c5e11c4f589d77bcf2f44ce720a96a2f804f45e9f266d4281633b069006161a14d35b744b51ddbaf62b5a73ead34e01e7048f85558d459530a0305a56107250abd173e98f5895ec77c5d8c4f3b349ef52c3fbe3c8e0097e7a7bf87a240a016f8699787f0f4854b0fff04d431f73013833dcdb34478b4f476e5b0acb214a5dc97ad0ee28334bdd67864713d995096d4221945f372e755e8cc60d9395644fd1e2d7c7e36f5b9891fd6eac84f32e6748a405a3d84e5c273698a0a0c9b8fef8ce3e50171766e29aa594e71ecc422d4fe776999edb153ce514ee65d6151b811e3393391dfdd80a224a1486cd9f4fd853d750d2d62ada5b808d4d70214130f23d46d905ad0a9d7abaf6fa92960fe4f019ad8dad5caac31759caf96e932c5f943bc3e0d7de8a5769944c728bd2ce00816be09c674d8f3f7aa71a15f9d3d27e4a64dcb90fcfb229cec04200f8f3a9a5eae57974cfe6eb1c9de30d5a2df1907bd346676310e8a4696becb456cc05cc0bae6082dfb2be19a132677c77a8d042796e3196f994ce10e1591a2c66a17bdf2da9a96253c76e377ae654685e19986c17549f10b7372b826495c12b1f91a4f8ebe052f86b326a7d657a23ed4e9d9c4dd6adb1b4078dc0d5b9750dc63d893b3a4256c0d22969ee219acfdd43e5abc7ab4a0d55db22635b79636f30af2c4ebe8a5327d5067457a5d5484db5522a8feef0769228302f5a7e9810ed5ed7daf5ae619820ce522342376876fef30924be252a41a2c338ce3163ad8e46d0dc2922cdeb7b6d97ce98ddb4715c851d6c1ab65fdf52291bc6daa20a27b42c3021daeb78d061cee4db5df1220155ba877ce17da5bff55314b9657a2e8acccebaee2cf9c75f90b546caf1fdc003eb877b210a940f1200417f0fca61c6c1a2c2dd8b7d33905a99efd98004d8d9c5ba051e1706862e1996f723381e0b3d793bf7bdb6ba7a3b75a9e2f4862207db99a35a20352493ffca0b094d2104903695fbb7fb33f09d18f1b3c7241d70ce45fb5c2e781c0f82b14e7c850d94f52479e78e9981745df5e5ce1c24ba9b57eadf88de6cc53aaee2b223efb1377b4d5e1d0ae12f0f24d90831d820a7a4a40baec3bea183d47945fc2f290f6f84fef40a408e2f126a88a340f4c474deacd2fdd6b7c5609576861a251c518d0f7fc177c00e386e50945b74a9d041477bb8a23abda535f7df62c71e03b8dcfa9ceb4995839c1a1364c6a2949c78dc07c744d216dbedf6c8137cf691a0b95fd19d9ea320bb001d564019912f506bc4543834866e274295455d08b41764adcbf3d3adba3ad0f0cb6439a6a18cd6eaab19dc955e134a7b21304b8a5ad8d21a9bd404417c3cbd5ac4b624208c0aba6edfcec45b0be235a1be6cc754e2cb9b0525994d6082653e143f4a96fb30884424b4c49ca27a5f1d5ab10c0e45a8b5d9a94fea66188ba2b7b0b94015806e9470bfd926bd228c07d1c8755d21d2c6a4096b9b64b21f175312cd96ec10cc8298fb0801213ad45f8840025386f2138b4bee71da329e88c94b621391a37b207af419a584c63b66c9f6edfa11dbbdc9d347b69fc740ccf3690be7486fff4b3330e5cc8ba5cad4d49138cd32184310b58530c2161e05a16ee32ea33fd29c5362c0e3e9ad0534357e3802a0cff511947760a9000564d6b95f1e17b01bc90568945764e92c8e0ee2779f4ca1a1ea91fc8550e6ea1f09f6e2eb199e32cf1640cd6619dfe4f988050b5139fb7bb4331e524305c7aaf057a1a57eef6ba98c59898cd5982ec5e3d16631dee2ff9d6b148c03bd82cb5a489f8bdf2ce2edbe63cabf829ab9a25541c80b4c2127b6635ad5ac8fce66fccba29c540aa9c2648dd276160ad721488c8756cd5e42bb5bae06ee7b224d79bf6ab608881212759dcf",
    "2564be518b0cf9efa8a0bb15a6c599bb0ecddbe425302056550168a6b4f1aa48e9ec7247ee0195b7cba1b8c44274c7f9825de48357a68a7d3f8fb32f2d16093f3da50b735d039f1fc46ac4ee57ab66b0f8fda74d1d29be117fe6454cc9073e30a2b142f57e5dd1c647dc3777ee0a587baac77f99d80591495733d342c59eb17ba7efdd73edbc175466629e7fa34192ec77451c43db2b4a49a20f5f1f62ae526198b074f9e08777ba728d923a98bf496af377c88584cab8e2367ab3e0e5bf6c312a2eb0777b59ffa40daedc9ffde86ebcc1d249bcbaec26b24c145679ae2b766da45d579e8d05c16e06529dc469b0a8dffafe59213c0d912670297d0954b930fec63508a0f409813f52f9cdb5fbd316d4017015da8433bdda262441dd8755d05912442436db67672a07aaf7fa8cf92f0e003c537be33d798f509e26972d03b70d177d98c74a561fcd2c5684311bb6a6b5bf2df01237a3d419a38bdda5b4b9dad933b8ae0d276e1cb3e13554b7c9d38f6064fc9f1c605c289052fa817aa54da377b249a620533152d1156ac42eeae634a8e749d8d91e6a02e00aca32b1beaecefe14bf6b51232dcd5a251b6022ffc3ba5644a3278ff5a50107e5411d74e2bbb86530f802c905f78d5491be4345476fff375d4d257c07200d32c8108952db0c3e6ace12b0f8b3a63f61c621588cfc9e29b272a2a8e499abdabcba013aa00117c0df1532e5935ed75ba1c522fb859f563fd88906303fb6781f536be1457080191f4c8453719e2e9a81a383f1b3c1962818f28137864dc118492798f2ce889069af0acb31febf032860cea3152e0c4c99ccddaf67d6b7943d08e4bac88ac8b4f686d0bbee6e8ebe3bc08538adc49305ab203e15f651d219c3efed446c0938e252839b8f801ce7680310e666cd12f01ee1cbe2ba1782366824b4eacd3e7eb5891931a49ecb49e96783bb74aeda3b7499bc829bd3492dad0083ea79f291778fc7d97971ab16c182857f2c68721cdefde1ae6e3323072d3762deeeafd87615869a9ad8385056fd2e3b5f20b82f6eabb053ce3a55374546bae9d4c92fde16592e78949249474d89c4292ec52bad0e55950e5b5c30cd191cf4c72eb81b153f7c9eb838ea913293e04264da7edca4c2378e14b0c5869e6ec38b38983f152010daf1c3f6a22e6ff357deb21595d7b7cb3b95fd6c4bdd7bb7f73072c5f222c29ce2619e67f2e178408702529c38a161f0a0f05c0479f1ebb4dcd3f19d6e2a5873434a78636ba725ae13a719fd7ac0ff19ecc8dd95dd851e1d383863f314b8c9ef8c96a3f628598915ed498946bad37a8f76f1f0cbb6ad8a56fc2553a39fd5b8295f8a60669a0b9959c2db86f32e256598f8933c285c80c1c9ee57a5dfa88e0569c644e0467cdb887b02db15d186fb69a6297331d19318692952553c4aa4e11b4fe3f0febff48606a22cf8014c59092547fb1a34fdb2bab2b5e2dcc6c2591a620fef8c6569777a4b49edaef3fa0892c3341ff57c731481cde7d083f5e35df12581f21ccedaa9c508963ed2f156bf289cb28c2a5c81e455fc9d0eb77584eaed85e542c7b4867d56e1bcaeeb439167544df690986948d651d3a77cab54416a8f03c5ba40662d091ec5f2a266ad2c69ec0edcbcd93e732ddda320d40be1633307db4b81413d8f4ed64e93a98c551a14e0bf297e8758da557c5853e2ce945f948dd465c4c1f730b2cc7575b6ab02160fc8e6113b1284ddaacac9eb2494c1377339b2da094bbaf673dad7ecfbb1a67fac321ab9f71f177fb7401b638329027785b4b2a9cdd15557cfd600628805758e9288eaa87eb2005739d253e7f017439bf612bb71e25fc8268281221cf3378fe19ea3d6eb861cd116a926e37b77b6d60a6533748c07559c69dff109c1c2b3b6bb6fcd3103325ce77dfdc1a6c8ebcb3eb34abc8ece824e082a5e63de9467d8b5925785bbcc495ebc7fc53034063405ec6ac737e8a910df58c020dc25742d8b3f3367a95e2d087f2b5097bf56ce7a86f008eb7438e80986ff8f651b0d056e5dc3ef25d787918f6182a7ddf4acb33e9ec3e799613463b4d341c08aef6e944e74935972390363b0fc6b26629e7cda36a69829da3870e37b056e8371c7667fac3a1fca3534e322fc2ee5b0a41ad42d1e765a570857fbb9cc4fbad250e5b4cc735995210c07bc34033f486305cf8400f7eed481b9f3209ee0db1032cdec229ed850fbc74169d13a1503eb3fa9d00a0ee645344bdb50c655cc814e37b772715fd95b940e755a891ca11aca54fdb70d8fc8da7292e093bc7893ab9d789064c7978197e8cc3f6f9a7cfc67197f944adeae158e36cbd420b9ba8cae14231fdf4f10a8eceafa5dac052a09893c9bdc4a5ede39a1aba5a9692ab4dea4e9077e4cd2ebf545b5c96371192249b00aab2df14d0d7d3988f75abe363e6a67b6ef973eae34ff8e2e7e35f2f863ac04f7c647739656aac00dc263d31e68850c5cf4145434acd11322008b32c039e967ead5fe24eb88bd739f191dcdf2e35a59ca67f85aeac8ff0a8823a44c7399049effcfd2d3985e690b629121fd2a5aa4220bdecc82f42906613ff27183f1ac5680f6132c4f571641ea49c727b1acb1003894cf86c055ea69b7cfd2f5bd612d2a58ebddf66ccdd0b63b6893354c02c448d9fbc63f18482e2ae5d0c1a1f8cf747fab46079d37162ddf5d295f3669fb3d5f26640b0ea927fc07a49fb5c6865d96b1652cfce35ca2f20dfdb091ce56a7abb62a7bc148c408a92f7235eb9d7330e566936cb30ea7d83a1b878ae1fbfc0844fc850d446ee6e4c187527dee9b1534208336299eedeb0a682ef18a113320782bc92f5ae8b6c5cab958759c840c42c2b854c4cd6b588cb1cfbcf9bf897b83f80fe623d106b43c506d5748d9e6bb6b2ac60269e08047e9fb8ae6d041af80e6f0f030ad0f822bf0c277f1276575b2584080940932622079768762a92c8886f8c414bfe8b324d75380f288d7e402893d1f8b551b711469e4a5429c7dbd4fe0eb78417a41a7ffbf9459dafc7846d28fb2caebabc1662527ac961b6452e72772a6ee44248314965c68207474fcabb66180095b02c797850e0e84fc9e736889f75e3846b9d2423d2438a73317700566cc2943c84f9254ad0bb2ef8d4413ada3b96db67cceadcff81b629cac01baf71c68ecaa046111326f02a5a660f95dbc227b15e1e891186bcf2db7365050e35c479499b0a42965a85372bf5f97d0f94b6657ca574f739c95b438b0106d5c509b3d6144336a4bee8701e10cae7d09cd4e0b982f1afad64a027139543d3744eb67cb65b3f95836ff2eb9b67ee35124c6f260b4d5c44032d8c9ba8ad52d931441e7c1e402c089e1155c585644e55c7a37d1fb6af045f6704c0b12ec0e43eed915c668b9b04f7f2ac633e0751cc1647fc91cfd5ab774ca1eb163875fcb2f8d14e3689326ebcc4b93eb1dc4f0a522a0abf4998be635f68bbbc47183c3ad3794cd90f3f65f00f508047a4067cbf4c2dbd958850479db02968e88872e86a7bbc594aa73d1fda9d7cabae1f4d2dc68bd1264921f29b4925cca832ee4367bf4d987a811dfe69a383b4f3e2306e49e46e9ccdd08ee37d8390dc35ef41d87e9f45c17b3e00cdac6269d15095b4a7cb1a6d111cf4e179def50ce1bdd7bdedf571d1b2b7936a83e4bb7ad97528c211af72699516d4b1f48af3ec697b026f4731ffa357364493276a71bc500e2c19e7c87d30be36d3e81d4e0168e0857882888d8876b39966f567183200a1a954c5fe08680c5c75c732339a12b2dd9bc569fd3ab81eb51c462e09b068d13b1c1d2cb8846e522122d8cf4e64db36840fd68570f7168ade68c834529ab8f30f5c82cfa5e05b612fc08383f06b1084f9616b8e1281dd4b1ed46ff023f9f7bd9d39a7bbb1bff0ad9c738e1fcf4d2db76175be34ccfefc43b0a7fd2892776f3bb2187c8dbdd3aa2ca777e20acbb5ffe45ecf881bef3494b2d4489c2e67f3039524530006206c1aa3bdc5ee6105fa23120eb59ea4bc7c56055fb5bd349a3d8aace40d27da3104a2ecbcbaac780a86939f9d6e1790e6f01e84870e6f25d58627ed1c3c6c45840cda29976ad27832042dc13a24f9d476972de9c06a88fa5322bbef7ba252f74059b48860c7872b59e85aaed6d2e0187cf1b287c596e99a4a36b0da63eba00bf396d201344124911d2f3f6039e52182e0a022fb1e18d731068a8eecb67295d11c52daf1d7625192ca1836453370ab89b7d80472a57eacc0f272482703b2c0ee702733e5f3d5cd0f02cd45245ceeef4facb3c6a03f1b68da30aac9e7da20324cad4a4e02a33f35d98aada2bc9e08807b5252071901ced768cf513c2d4ddfc51de20041e8d58fa6c897131a4c7adff71a1aa1ed2f58a5341cf0c88bfa3518f77c0ec9681d36af651",
    "391246769eaf128aabeabcd537b3f63289d3d2972e8635646e0925f57d666e31395019e9de1a950993b06eb01a2d64cf92998f5d8565ae56e0d52954781e2de6608c6536143978bee765154199d5490fff3e0f21ad1f49438d27a10007664c650238b22cbdce560066a5ab8d7887384e999ecf684348eb5d5f4c4a28eda95dc628fd904fc87be117bd3c3eda52c8995279660f39e1299d567127fa61809bf5793e3f44ccdebeaf7bc513ad096afd4d3cd75cccdf9fe4e85a2103c4e3bcddaef25ca2507fb6db9d6f4686eb799ff1d64cc59f91d07536e439ae155e55641397425de57df89474841a42434a4d5becca4f822ac247ec21440a60f4cb0f7ad7c895c4367b49ab37513de77691bc8c4b4c878ca4a3b3b06a28111e930229cb514dfd81e257960a37cc35e1329c697ffa707864642e2ce451d03c91ef7b529035ecea81838f286731a6564ae1fe14adbfc246ee5abfdaf18a4268b495e54493b0db9d56617724cd30ae1a7eb0ff54965c8f05499ff811c889141e373b222fd0d3b6fa4e194532dc0cc6976a739f5aa12142b422a9764fdffb46bc156a4f5dd0fae526f4a686e14b8acca0a640ff486d9b05678aaee1093cae08f2e4351b9db3fdc764f5ff7bdc37a6d3e9811b5cfd53e3d0ab364f2eb10f8bc59f7420cf9120b6d2df4eebe7d0cadbed21a21482c191b542899e50a7818fd2d4add097ba7705446f279b74ae597366c9640e1d9202f4b3f11cb510df734007339883f59ad44b50f0a89a0c0c1ce44a6a3fd173bb605b669ea8851edfa52722d295f42dfe060bd351b3e353ca5ca71f57d97e06e965dcbc4b5d17e1259f696ea49ba4e3587586ce9ce2e92abc14cdaa3abfb41a87b5dc19ed49c790c357e233242a605ef679fc3966e4797485d2796e62750a309306f8e9035b8e5ff27e96ebf849b885e5f4c98b3b886b43d6b9d2dc892faff0263852c5a3ee8422aba5d2ca0bc04ea5b1a875c41f1085cac0ac43f6d008daf78846a72041deedc16f80c435e91d0a891606f2395174f8295a477c30b7b5b3b5f2babe171d2189a499fb52c1fdf1be3e586dcbf944a93fa8d995b195f8d182b476bf1e82e25c3694549d0f529d731b62849a50459535354fcd471f58c79219a42ed9a268f9343e31e52531c3939853a61a238120e99d9214d90a4963374a7e3dd40f27ebf5fefe9c724195352f17b0374ad024d1549616e88db1b67767aec6c9bfef7140044a87912b90bcca4eedd56ac964efc52026935222e1685445ee16411a5de07ded6be7981305d4b1b20afc8ad03e46e3c106803d477f8aac34aa7ded61cdf607ca171e8165c08673979a5165e962814d4fa102f60e9cef9e58568a7b66a86152102b17aea589fa781f462c31f91ebdeee628891b7d4ccbbe6ba201c29d5843415c1375dc4e56fe824a626b0a87167d812e92dc0ff4dffa04916c9117744ae4ca5aacdfe2841cd69cb0fd320f712061d726faac6b474316a0c480825d992c84dd9999e34e5a965c75d4ee5f22cb8bebf62f747563bea6bcba922cd9731b6343dbf43ea2b63811832a5733f1e5092725fd40f1e5b576f80de7154f0df343b28cf0c14315c297c5eb9b71f9d3b046caf5e73de64b8fb770cd95368fc73b554f65871c5f24cb5b37dc26461c5617cbb147606459e8d427b448e0e4f609beec7809c54ee873c51e37100cd1f3f617a1acb418aa3d396abba526e78482ba2d834a51a981d18be368b5259f16150f52ba33dc6275ffc1c521e80498f38dabfba0dd3d35dbc74307c3cc4595404393c02032595278aa74d46a6b4502694714c332c37f6771a3e4376ec14493fc7ab0b8dd265552c9147ecdc65d58db411b55350438b3a640e4c45febf8de5c9af8a48c06f23904d3d6772d12ab07384f244d048d517c4eaa3988d4a46386c965c0211d99d11cb0564e56ad089e3a908521b314d896605b2fbdc7315b905d63425341e65f28d07700eb38078ae714411a47e7304d36cd921fb5892ff0c745e12ed3e004085c23d39c6192122b126f6ff08158f058dd865c3ad83d2c796b7fce5f4b7d3f2f917b7691020ecfc76046e8cf4595086f2befae43c936170d0084d0ed21fb8f3926c2f6788a338c6d625c6914147848340b806732cd8a9cb3e5116fcfd8e0a6a16d006f5d6b3f9ece3429c67d20dfeeb78ef43dfa9506d10f2449de798741c907ff30ad1c47afebe426f2d4c09a2c79168a97b496a532e87c1d48c05c5c2e1b843807aa8f5c040150c9e6402d40fac214e65f20a6df1119fc1717d0a258e9aa185c30e2de98b80acbeef2d422212b2a99a82624ec8a246ad6e731b6ba3eec98d245d7392acce0a0c3b87c1e5d7e848886fa4f202c7143a97a220640866f0550e923e116e07b55ecb0ed73a0851c35f671e877a6abf1458763cbdff8387e9aacd4cd6192c09cd7e499a441723dc916a1740985aacd520455ceef26e3867ada6c178ec2f94592665849eb560e8b40b502a7e5e9e0e8d7578c841a3267739db0c5cff0c17a22129d9077b174ea72ea8eb1ee3a73f6d04834209c33f7d5cc0fac8ccbd92f5fd80ef98139b4299b4b71abfd150658bf191c83df459228418980ec05b1ff83fb15f96181f4a4f89f2ffe43fd4300c71525e3dbb68897c06399b8835c4629978b7d1151ab6cf77a61d61a16f302c58fcfc5f8033b5ced822b080e9f17eee8cc4cdaf811990b770f7a6e267faa1a053c16f491cc617edf77654b2492638bfc94735b4e9bd9d81fa88a70d67b51db03d597007257bb0095d3823870b15a418a9e4df33a3d13e5b0cefcd03b02479e63e838e64b4fba5ed46ee69be6feb4dd0c2b2acd724487afe95ce3371177dbde0e09451109aa3a691c71a36fc0c4c64d2e146023be01962f3e77a09856dfd9c4c2bf3bb0c32cedf6cf0e63e47037222748261bfe65c87aa6c93addfaabb5193891752e21a492897da11e04663f0c4135213bd3d1e97bdb9f7cf21d8e0eb58aec894d3889e5c46dfba566d23c7976073ed7c27a771790de5b7339a3bfa6f50fc3d11d22ddb71b99c37e153dbc20082afb547584bd5e93c73a0888028c6db040555cd68d8031042e5ce316f9ecefbf8ac13509343c875d828aca08e1711f44902eb16fd92bdbda43ff8bf5826a1a0c9218eaa8c5cebbb5f0b1f0e81819a0513a11e7aec8eb0ab795bb110688eea57d3533d5492fddf9aad23049a0b969d8000bea5be2e3a0489ba46b11600946f5215a9256d29440c62721eae7ea3d7d17f41e0d8b92a18cbd729bba3352fad33edccb6b7141f4435c348c6a0b2bd2b6f9bfe87255bf911f5c31674826954331b97055044c9d19694c379cac78ceaf074bfb0bdb3a0287b2bc6188b19c18e16dec4a998229ae57300b73a754b326321de65c0b5ac3909b1a95bc122e0a4fb3ea212ba8b9823094bf09730de98e7406bec0191c0f0a530794b8093b0723124f6a113f25afff95931795764142ef84185ceaa6b8fd80f032c5d04d35047ef4056bfb30573274d69ac95264b97d6d11de63b9fd8282433359a7e8731a5722078d074becd14ef85641d48bed69e00233f19c0d203e69d8f5f7eab38718fd63f1077688632034f15834a352857ff6b1a25cdbe1164ffb20545907a0f63e55f6d684e2f88c5818f362db4b837cd41de5d4a71e639748adc54847eeea8efdcfd65328d4445e9649523df8e8f14051a82654b8d94b583546c081a31fe471d707dbe2a8764d0619ade380582054151a1be73e5d82d4aedecf011daec571bdc1a2d8c10cdfb4dbb2f10b4312ee38a09ca01466aff843a2019b4d0352aea7a4f01790334187c5b5b5fd00b15cddd6000ef59d319e0d1e858825e9b85fbe8719f06d4e895eddbbf7fd90cc13a3d121b188c5db1ab720750646decb548f19a5b90c7daf338807f3d314ce6c72892b0130a615ac35c165d7f17876c1ae993791d6725dd29f00256fb5ad78fe4e0c8ecc03628c5dfa196659cfe6b2502c58bb2a6dbaba80c5802f391d0d206de48d60f86fbafd04c5157cbb78a931a96e90f2f3ee7fcc9abb3cce7b20c2d20b4c72c7631cfa62e78291c3dd1c3c781fbcbddda6a37fc955435db9dfba5faaef64eb022700eff6fd5dd3d7682395251fa044d3c4825179fbc1144d091b6262c8e2398d527501d242ccecedbad38d1872a68e9f7bce2ed04f343db740e5de8e86e6f770758e0251f92a0a96749e5da702fedb0208b31067910d3cdb528b1b18a0d659cfd6417ffca339a9d57e5afe64220a6f4fe5a797a8c3a945d93302312be877e3a18d2000083151c163dc48a4c663b42749522dfa572fb013a398737cb351519c03b8801992a07f2e7885abc9d64d07312c83a0b5bf8ba1ee6d44752e13f4a12317e278c50f4be24e5db6afa973fc46010c0fd0e8adebeb412c76c570f6a96ee8a15be3d154d00f7718d0e22e346a0f1b0cae1dbf0cbe29f694b8ad58977b30626e41c81464dc645ca6bb83f5f0e355a0233a620da560f0511220274c4f84ba82c3f56a4533ea8928df90deb4f4f6b8d0f5af1027760782cb5cb1b432f8de3463d9ea0f55db49f570e83eb583f17cd71a475243bbade8de07a5e7448d0de2cd8897c8cbe21d612d29a4fa36ab61e54214f5aff019a1eb3c9f98ce4b2a8746461dc249eda183a6815821996834d0d853b51d23ec783dde3025b71dc09753dacf2860df36cdb09efc1f561163e2597038978bad52a5c809aa1474b9e7995637ecef2d750c385186836f4b26d10b1ee606d3ba2e8713fbe4ceda7a657026b0582f6a946c50f4b17abeb85e5c897255e84fd4718ddd5700be909feb942408f59dd2d5a3d8c77f93492327f0c4f806ef89e919c2368d5804f956f1b5c5318268752276456f38c118d411167a4b73c99004772b1e8609f056c4a5d9d58e24dc3f15bf76b3bddc8785e1cbb24f930a63e2d74e967e2ce329925889e0e623ab210a2c3a328be8fcf9eec703f07d0dce5e77106970e4ea5f34470cb131ade8cb83d37e8d3c20e8988faaf8945cf16814e1a803376b58bef83c286808cb1d058fb472927fe5be060d67eda1e131e409de5505aca24a7ae7d700c49429f60341b19b47e06799462375ff355476d28e97a5fe12d09f1009b5ab6e6000270f61db665f902bd38751aa308d5d77dba658da077831fd66382f0bc3a1353d0c179185ecd5657b82685575e031a921f662b3401e2e4c26db3579f14cf091bc76cabc97ea92bb3b2b1557d20a8e06078246635018888610e27bc0f64138138e12f3e72756f8a9270e5731b4aeca66ebd5e6b162c4fcc2c69f4d5c9b5aaac0b56bcacdb044f2a8dd90d15e99c182b6cd998c0a485dce29fce2f9e32660b72b5679930dd8f63d2ee7c0fa28f46f70caf24a210e1df7d2fba82df2377dfbebe9e4d6132b7be349bc4e3fcbef0062330ee549a4bba0bdadc241e957798c3bd1197daf16e212baa1306b2e7f880bf945c368a23196ed1f99f5da49da160385b6e500e371fac5897d88d0f6ab184a29293e8088a849d6dd685b0b5ee7fd2574954ef5b570fec68483ec3fe9548db5c3ca1f02a7a61ce977e941c4d229476582ae366f4a992d54447bfa79556023aacf9d663b61ca1a915f4b4cebf4c4d678f88b2dfb3beaede4",
    "0575d014d51a3be767dc78b7e2a07d2238e8e781af49c737aa642f413314a4cd870729d3f88513f8d9507e02377afe3e9dc9f9ce73855867ec2f4f591bb04ffcf2945b22f93b5446df4299ebfb463f2c9b9d4b27f08bb855b51dbbadfc9ec8c5adb508384235bdb2c41a526974680c091450508986d3f068ef533f65670f95e516bded9c2d771b4004101ef02ffcd271e04519b277919637e4ea4986bd5e1f72bb9c0238a0fdc50b51efa800df0de846365a2bc5eb0fc2f66f49c210df8013701c9daf8be949bce9dde06069f1470c9cc7c4232fb61e79577947697a5daea701c5a116781b1f403154397b6638a5f5ac47b899273ce00ab8694bbdad315a5d9b56ae3b02265a4e7c31f57e341d9c62aa3a75fefe5f2970ef9392541670a5232a1591ef64446ea65479dedb30cb0d04c325562362057d217be3cfe0429f155c284906bb585dbec083cbca6c612982f3456ee101910b2549cff943960d3d590657bf3fe8480fda93f8d92bd1280cf33ddcf68fafcbff25b11d6a25dad10565e77b279b62fb87c5118273a9c50ef4007a9edbf439cb9df85dd11412f2e55d615ea8bc643e4c24a3505bc3caf6526fbec7f0006815c293405d849b2bd3f742a862d6964e49754ebcbbfc235879e29789ed8a83fa40c3508fd9b62546bb92583030c80021a65d3c127b0fb710988c6b7802cd26bc1850537ed10c516cf105c3292d0ee7a6c75f8f142406408f313b133748da2e8988a28bbc2a2e3df86a0eebf376448091f423e4a87e72732b99c7288c0c3c0785c0fed7c51e40cce9dc7b052b2ea365cdaaff4f0e4853406ac902b07ed0170d44cc7596cde5bab123448e633db99f67a95a9393447204176cbc612015cf3682ab991cf1fae6bc9bb604a605070616d2b25992ad603bd83aac2f22d146f989ca7b2651e31d8eaf04ac4e303f9fa0390724e2347a0473af9f5d79d8d1e563a5f66e18e5afad9373417b647ac08ee11cb725dae12b4023ddbadb817722978ba6a4eab0c8ef87f7c712bf5817635f558907546916c2a1ec816008e196cd9d0dada660cc21a4f9d641f3281a99ae08de5bd5b68f59bbe4cd2368c99743f108131e395fb91420c2db2f726ccc1d14c6e241713ab2b43851c21f5d077ef376cfad6f9946d3f5af539103dd8182c5b145cc0801b681c6a1d7ed8e90d7f8fa9b9d0fcef60286ee6b5a6be175df68b5bb386aac0c91c241a199e7652128ad3e71b148d5a687e0219441ad9df28d542bd0d3b98cc488384fa1c96ec80743048c3e993ba8c8f7ec32a4c0f72e81e5949effd6d14400f490a33e88a2ef0b193cbb7552159ce131b25ad6e0e1932e88f2de244019b503eea8f7fbe21bc6a52b40ba28fdacc49edf384755f9ea56d0bde11f6fa93512561565daee48931cadfa315f135c458b5f958304e9a5bde1a2647c5066c2aaafcdf4c00ae56aed74d6d0987f9c89131dcbb515d6e3c29792e61d5a43f6d992448ce874b22d6c9deaf93c63f2ec95bc68ab402a2b5996090a6d31cdbec523e4367ee5e8fa167426fb6d7f14341e8bf7c9c25c89befbf397808338ee83519d9927ca405dc2af2b7649ea13bde6cc74a155e70ebd1e79399123b20a1153e506298bf25af46598dc03312b0f00cd4086a3435586574fe3b0795ca2d224170c6c80a2325faeab1510887cf911e2d946dc39715f77eae7f880c26b84ff8c176b1eadca40b2c71ac499764d5854361cceea1b0a50f9fc0de07cb2bda24929a95c22b749430d90e7c32a0e4770b5fcb0e461512c03714dcfb0af6224353fdf800b8ed02b48d66dcdc2dd412c5bd5eda89aa5c0665c30e8aeb19fd7206f36a985e1e761c568cb46be2a7d69259f40d11fa5a90c53768882859d0d22427a2339f95aa6db91f044bc97e98c3bb18c5cedd39c5444c92ca07ee5a4e6230edfff196474b0b71fc197d3aeb0b751cf8ea5300af4d7bffd7704ed0e239f0c8c30e3021211c80b425ca280b751017aa9301c96e341e3dcdc3057bc7e8a8ac56eb40717dc8b8b2591ce87d421570a56af031bfd8c771840c62b5b3d6f416d485a1ba3abf0608f28e82459b5f5214413d8706cec0671588b96dc0c7ce3b49cb20565bd9d33f3eceb07d6f107e1d1f55f416c515922f4e790d3867e6ec38414730085c306f8d73044e78c5ef908917c0aca03fb97474488f7f256bbf388b693afa6fb73b78626ae09ad29b290797d9bac0bf50c54f9eb4c8e6cbce0686d6b49864cbb66f70a0ecf895ff47402dab82b9784365b9dc1a0ec55c44ceb1b9aab5af7f3b8a6049040a6f704ab162deb78ced622787075e12c44032dbf43e1d3a389a2bdf6a7c6950f224cd476972fc97016fc4733d6561abe3e0a56deb016175987e5676833c03392ac1238e3d2e044112f91afbbb232508d3347e829758fc42cad3a4f2f499bd90fe5ae72b67808619a4f19d3751c4b0dbad4093e4b1ad605a20bbfa4d96f4c294943d46cf43d9458296f65cdeacfe6ebbbaac319c2c238c6a81ece8b53618bca1ec56ca8925b79861f241c32b25819e2e593232669a48a55ac426980626488c23cb93e81d58a4c9dbfd06c63f74511082a07631ec734127244e31f9383b55c4711f5154c877902f5455b6fd5c9360fbeb3f84817c6df3b20055dd95f4bd59744cdb0c29c0608a730b0b24142cc6ebbf713a86e6915d601a55bae3f442d030d15de6c1b2821c21e19b1e6162178a6a454539a2c8295a7a8508c512cebd29d9daacdac5eb6b46780a71054f43edbcbfac94887fbc5ed763007a0821534a29300c94ad171fe0c56d8605a32827d18d2a4326d577d3e4c60acf99cce730462242279330717024a3aaec713d9046cf7675354548f53fa6cb0b720d98fcbbf51b02d568b958d57f4d583d126ed3e343f2e12f426718a0c0ecb72c1b8a3ca1d6c67bf9c09c4df9f188f4fcd7d5fc9b9d8cb7aed21dedd561ba031bba0e1a19b280f6fcbd1311cf72e564088221a572f209cb6d7c0327503c21081ea685a681da74e5f764db23b7066a92229dd0753a423bbe350b4430eb046940d117d46c0e9d0cdd81c8c1e93f175a5faa1e5cdb3fd8b5c6f51641a3d16af94170fc0407ada6d59dc4023c298eb886e60b6db1f83735fc2b6732c92c7307424c184734be4fe6f5d9188a2d443fa6cc38a96591705fa2738c6a39ca0bf88af092d848580850400a9a6debc38f4b6b37edbbb6af392c8871bf76cdd8ee3c0f4cfd0c5f3bfbc957628c71ff8292705c7b1a301c7ff226f116102c491b49d7dd9c1a272526e520eaeed5f06ce3f586b34ca4c967b64960922aba52378dfa50df0344b0d585eadb2028e1d3d486fda0844241312f925b23c337315ef0b826601267e76146b00e6265d0c238690387741ea3d498b88c6586804e196003cc76337434d4b6f8182e3660407d38f67bb2da1d44dfca40fcad6166af7e8babaed6aab5f747a26affb281c9142cd44fde38ca2704db26184f6e9f59277f5da5f8105e6a9f67af5a2edfd921a53319818089737dd6990596f359e8a18a66d8e49b4eaf94492b28ebc5fa98c4d28317f6bde5cb6ceec9200d5bfe4e5c9c67fd8afa563c358ac2f8cf502ff7257cabc47a6004095057c7d5e41aa045d600ecc56f047ef55beac47ce1304209fceb40dc257333d9f3d605994bc7eaca3ef3ab6b730d5e27c2af9d9b684432302eb5f1597a3c0f2d9c8f0f8f39d32c9e9f9f75c49ed9ae766e349f5a2fc17adb216ada53c32418adc8d1c1869e34fb7a36bbce70e2c3cdf466cd362bf34c5ad5ef3ab44b645f670e8a988118d8f7bc329ef48d714b4c0611a76cb44b5e76fa3e5437962c2b5b31af49223eb48b58c22a76644226f81236582cc975ad041b8ec3e5a77b0e51e658f98cee94d70a15ef6a8ad37b6acf7805367d1111ac55680805fdb65c49a062b23b6d95834005e7fa11d196fb38501949c7ce9f538c0086fa35796217c9fceeb20e267e1e73f8a2882cd3f98cc4e42be100d073b9ccd5968ff838f4ab5e1c0817da4124a5e42b65bc4dd6012f3ba6949bbbd938ed99e0ecb2aa4321b8b35997fc08cbb7949f8bbf4ab36caa1c10ff68771510fbb7b400f7d4d18ce27106980e8269aa9d47d52dad75e39c76fdd4ad7a744a32380c0b25e720d1d697bfc3b8bc6090772fdf02afa0f1337fcb5bb6cf1871b3f6701ad4d019a0c78664e0640f4703902629d4325c8f4379e160e94f12d26207172f0d7a654e36274ce9b5064ea65ee3cdc23e1970845aedb39859ebd9fb89a5ea2ff4d75092b9cf2641e811728a9c6ac7c5f9a79e8d0c7edc1cf69b44ac4b27b410451c55f4a885e444c78d6a2eb72bdfd6d04c546c6e43e1e8a9b6ee17ec77252edd924c763d92d6354afcc4f3a71bf94653f109ff961ac7227d27dab71ba4fcb266db0e67eeb5cbc4ecdde93f57c2f9ae8150bb6c584bfec734fee428f925822cfa9ebe1cb1a0a8fdde5963748670839525761c7ae42677f9c78092b4a1f44a553b1a152fc59c8658c67b10a2556acf5dc9095901aa4e435792cf8adf76695cfb4b01688ba7b9a6548190e539eb362439d39c229b38b23e6bb8663ea79e4fccaad03019a461b0da929c38a4f7ec012f287a7b8ba45c422461f355cb7e2b0a842f6a04276852ab2535cab4fd1911eed8fa4cf9c1c9a0be81194c3e1ff8bbae8216cfe3c53a294c65fed5a9208978b812079ca0f0eeb533fd5bc1d8b8a39ef3625a4f3c53fa7ff7778a2f321428fcd5a534c938bbc18e62cea3e54861abe399e3ec7b88a0c62106f307bf668ee4b7278a0397a886f28552eb22a05b1222eab83b418b154466ac95b3df80755c4b6ec219a7cdab722bef02ea207861dcfaefffc279bcb562772a791ba2c3f1ab353310a36cbd838b7aa122e7a66a0a64516a8f9543d11d260826d904a60fe926675f0d5bad33fce69678d4d172233507f54100009216e79095ced8d4c5f35bc455b2abe0ab1e5efccbc5cc73abb306e496c6edd91ff48d9ca603e4a412fe0504c8bfe6cbb29d52d12083ac4753ac9bb50103a5192156f6baafa19ed784190f5093f1458f89ac14ae01ed6af670f30c43e629bff565c5f665a6357189deb2fe1f02e54143930f6e3846ba9b1e51f9ee6f5fbc5cf1f8519fbccfc95dde07f5d62f096abc29cbacf63cd67324d96ef20b71681593d9dc141c9be8aeaeb8b91c2686a7a4260085e976496e0371b39c972dad83530ea3272cdea34ae5a862d3438f50aebb8c19fd55152b1cc69832e0a8d2c349584063e6ae677835c855745ed97ffd93b08758525fb644b4f1bac08958f4eb4c5b5ebea5772d69c5bc6ff2f0f41b4551e6310b00bb88ce8d0177e7d9dc6b38936401a5aee9b8c1b6970b1a40a06009eb6f352881dcc4c0a683eace45d655ca839",
    "25ed8f8c8c08ea5726e19081ad1ca05c7b9550ccd3761c9691069e6c71b71f6872b6a98a70b50372241d9968fc356f6de3f497ddc4a863f1229710a2c4f417abd1d3a3c81d473fce6702f96b227ed905323be239543df2b76e199c7f4f3f868ed5cd5a03d99e5ee6013c181bf9816d22c8186caf337aff29bb770efe07d106141c481bd4819b759000cc18ead685a29fa72f672731ec5f4f6bb1f975626eac08b672241cf017d9e564f3105d517174db3b3570e699205863e890357e20b0fdcc1afb9e95630ac70d9fe26f239bbccedca81448e54d67ecab27cefbab72372d8580f5e10b7575b19ab6a9c8a63ba4c86be436867dca045ebb80ece84724aaa0b3cd0c31f27a3c5462b442ad3bd0bd30fbb36ce485ac7bd7a49f8aadbe16f3abe0bfcf69e39eb9b7fda0c448391e3223a3bd7f801f5ce3a213eb82d0cfc68e5a34ed4667e0ab73b119d4702763ec1d5d8fb4df4df79d8c88e970e3f10565560c7333afa405f92be68b58fd9d69edbf49c275cc69fa999f1b857d8e72534a178d1c5b1faf4787bdc4a683db544183520d7135aa426e865117a4d71d28f94196e9794b16b5bcff4eb6775dcaf40621f086e133877469316cef18411e5c4865936fb467e54743e2b2267f70ba38500bfb63d9d1eb47c3c4f6ca3f74fed8140d2182a1de278ce80582d6fd331a12cbbcf962b19ce8e56f0fd1a63291c21777d9f8e17ada0bf20d8336ff780a07b29c6ed38a804465c837ad42fb39cddb16366e5e9c7689157092b4c5cbb68d055d402446640016c7ab1475589ad2ea8d0f0198a0655e50304be99e29b8326ebee889d949d441bbe3011bd13291082319f1213a4212c110d32db0107a6f418f51ef8b0252d20d5b6997a14c3a85f338fed8cca054307e92c0505f57524d45c3b4f2035f6ae4eac33c034597a80a9e9f3f25be6f9ec5846faf65b8cb598e66884aa89d83adf722346f9f55498ffdac85123455b7188c0164016f4d4ea41fb04385072fcd401efa27857c9faab5df7b4c0a2ebe7723c30e32a9eb3d80d204222a229d7dff790fa8554005c06028e35afa7398dd17c7827eb954e7482cc756b47eb841cc2961484eaff6931ad8cb3565811f2b00966dde46ffe9d37e60abc17bb4e5c4442153177f10ec9d7964cf2cdb35745742d897e8ff496ca6751cf0a006525d49d8d56a89376a90d9061511b0fde51f1154ed3c846b722872a45472fe069d66382278936787ba8b377d13b5fb6bbd594a03d891005c51abbbda8232ba3c5729f76712aa7313c3a01223c07805cd1960605d32ce1027c6c3dd3184c54e01bb218774021d95ef16008b4a76b159cb544d426444db0cea58082a62baa854ecb07f49aa013cb6270907788dd20498454c54a1189a51ab8d3aed7c8fa37446e8ee206a542e33b0f210c5bf824fe68f063b181795a78a3aa90d63904431afb5c47dd69dd2bd1b3dde22869b4c3f144777526d4c86cb1d0560c2146d05748f218a96fd8c28321218fe5bb10742d8d3d4adc3f61f1e06576e42c71e28a9eb990fafa1c209c4b8339ff678e77ef0e16c10fb3f8224c1fcc661d5fac0f12494f8d0209c4d30a65ec9b842c7fb729081cdbe7d626984df0cc1143a85a77ac71245a783439c7bc3787fc671392e205b3ff6f401c60a839361c216d639d3acfd333e1741f1c5fe7a04dfaffba13d643a7cb493b2a155b9486b4cf4662dc68250f9fbdb904b7d1a61229b0c3ccc299710c0531b736c356a7b5fbb5dfa363cf7090a811a80785c22d38da7efd02cf92acecfbc3f9f313cfff5a6dfbee92789e3e3cc7ec946b7ba97ef514c399412bd9a690380815d96d5e38379077d2a4ebd3a3b5df875403b4d2646110a6cba6c57fc2658e5cd8c7a195d127c4fc63ae63bce273ffeaebfb4b2947fce22dc1262c07451f9fa5f8bb7109dce76f11bee66ff512a488e52f43f5e7150e0448b3835d0408f1ee71af2b15cc7be0838c94a347923be420a64d5a4f9d0dcd61076f61ca8e36e1408ed779bb110694c8105e576b5bd42c0db0a454fc8e8a89d6be2642e3d9ee79fc2def748a94064550d17d398f2c22eaaf197264dd065f6fccbdd6344e3f7b34d94cc46aaf2a3099954fdd8e1bca7bdf402f8b65ba066be040d3bd4e633aab9821b679a87c89bd47a2a1cc960577a5a9f617c23baf7624305f8d2ae161ea17905d902ab3a845d5e01b7df7269cb5dfb1dab2961a284d8ce25ab2d0af05c8ceb9384d277cb592d46ab969721090270d5e57125437b100d318a1bedf76830b3883008301ad6d5e830472bb3263a69405f724883fb6d9a73c6382e83b1c17f02279e3eaa47451399d23a5ebada6a02f32ce01417f959ba72c78529c6653fc6e2adbcfbb6d0633d45e3a17c959dafe3d576ffaa80fe71868f2efd853392846f2c689a0be3fed6c66f57137567726dc1cfc1a369095e37ad699f6e98583f691aedb514630568d3c7782d35c5dc143166ec1a5ad2178cf5b6e7c2de4e70d6392f561c3c5991fb40bdb14b9b144f38b46fefa6b935043e30b24721c112ab0314efe408e849e791fded5684e824ffea48695017b1165f8c1915aa34f291f0466744522b26aab61ee8b5d195a22d4d138bffb462bcff2b08fdbe1fbf2583a01a55903666aa78879477b9c91cddc91421c6a811371311dfd4806924f75b64a9d7510018f7150fd2f0b05423354fc0896b29b95f8431ef6e3fcd6bb474c564ee5a2613d2f17d38667114b1ae83c7fce9df3aafef24db8e6d5a828ab8581b82293519860e8454aa41537b8cdb5d5d5192b272ab8816c0d08d3635f08a4c284aa1f886a8393413864c198d8d1628e9c34c439baea960c2d2e1e2fd73383f0c8e4e40b99b56fe66377366ef9eeb400fd68df4886d06385f776d058783f90b99190c6ac2105e1f73ed26e7855035da6f8e125d0887510500a828d2b22dd4f4d43701599e50c02bf4851a530c6998a257792fde2daef946791cca72b69a553dd91b8c649252ff8ffaf531ed8b150b4c016846d7cdde2f522c42411c008427553e061595d1e0c255882d5a3644a6b8ea24286dad280d71bd740b616a3439958ce713d7447a095b628a07c80bfb440eaec8de558fbc91a5490f7b2911a17297cc03ac6e0d588a09bc41121a016dac86085862da7fbdb3d673adfb68413dca60921bb296eec339df473d0e506b575a17fb983ed7f37aab6e6c9e04253f52572c130e8308c3a9f39ebed76f6700810837b1cb470b799d831bb47783c142b195397e6b44de62aa06fb0c4590cef025f5ea674fb92fa50f0e72712b7ac19dd92c5004086d0f7e73b39d4dbbbad292b3a34013d33772287c19cb37218aba724d0ef2f5603757b49727cad8e4946c3a60c274c73414ff3ed4e78c960ebf1ae2200b298cf5d2145c0b71a7ca920871d40f5e0a0a6e683ab88ce6bb527016715eac064ed4ac6c6bba8f4badcea7192872cdf0f6d8094922838ab7f33417c1d2da1361a8eee5f910f70031b5327535f6b61a40778a0d1aabfe2b7f459b33c6bb12d0809b10de97773cdbab6b7f77d5e9f84ec4d7092b83c7f1fbac0af4d68333541a4f56c0473168758c05ace5c841f1b9e6aa7e60e0a1197cd1169721a067adf5cd9db6f56bf1b4b9d812dea20f572ce6374bab9092a504ad08557eb9e5fa3260cea6f11b531d0872454055c6946e7840999da70aa0b7204864e39b6b74f8fe85044f2a8f9341d062e9d70071e3f9877b174f20c23fe0c646b0f8919fb47d94d3f67c9bd198d6e9246e7355a4aff47bf95ae037da85d40bb1d2870a15b3c4be5736cb15812927f72bdb41c99f652b2b778dfde89593466212d6f709243a970525baf144774149e1cbdd7079676e42a97c741c1260a286e5520a5eadfdc6f14ad1c50879dabba7db303941aeaa9bafa4b2c6be57f760cda5ac347ce32f7e2b868dc5f0ad0f1f6d5424b2a87705488695f1b010ec20a608791da806f37029992f7dd3f638c9fdbea3ae0756b48cfa4796c0a09d47b688947e319c023f959933296ab3d7749f41fbaaaf86be805cfb7b771fde0dc4e25da529c35e7f7fb91e6f369847d7aa77c55d19154d3fb5da5063518f5033cd0fab9e5a9c93c518e54e056a452a325b9dbae7f68c5140d47956795550dc33037f6ae72c3093dd114fde8be93e6d008eabce98fcd0bb07b147e07beb8681558e8130dde1467f7e1c79f0f3c6e5feb739625468a7e8ac0754a81337d8e4bbba0c6141f70cd4d0ca364c1f78ac34079d7421fd43e9af4dee97928273656f255bcaed86b76bc0c55a4871a92c2b3ae91447604439ebe150856d02d2f43aae9d69d499258c9f4833569a0491afaf4b197d15002330ad83e0666a4a995ebb2ee4ad8065c401022effffcd8646dbb26bc1c072254f5f76094db0ac90dc4517ef4fb1b47331a6293736b85bfcc1216c7b5ec31dd32ae68af04c3c14fac13a127dda2c909461aa2789b0efbd0efe0865d2e0095e856b9f92aa0ada7a1dc1fe7aac9bd98e281e72fec1d60cc83ab043adbf4237a20731c9cea5bc94e5e0ea21d7e3b0253106fa64a28274560a7722975fc1b65799ae45e08c437be80165ed1a5272a3d870b2b3c09e7103372d6b1cab4d4acfc1393545f63006e9ee4df816f97b8bc661c4a5f2e4326f97b0158aebb5a60493cb3dd877de8c54b313c638be7cbfd66c746cdab2dd25e93d143a21ff79de7de245b5f0e7c5305132f718717a722fbded06a802eeb9a66cfd87aec9bef57bbf28348be227791d92e46ce0ca5512f513c09c3284154e5a05434e6b0352af47ea41c04db4b6e7acbdfbedbe7cb0d0e33e2cadf4e94fb79393068251fed7638fa4483c82a70a0aac7cb5497b9ef2cbd3e6f3ef5092bcf410f0556a7a89fe798a7db7d1bcf5818fca45ba6add242b8d29d18bd02ce242dca413ded6b538557b78ba0f51d75e4d0f7b594134038523a6762e13fc210a8417302cae96583991c492223e38f6f51a8fa70d1f2ef58b3f0b9bee3ecdafe7c0235cd8b6e7a3ea7224ca4caec7e0784f626919e078eeab62d76049f7f1f6fa7d08b53d89d8926fa2370063de5e82d9531deb3fb6802cd5e5ef5adf8ac1cc260ae2b128b31439f40d84b1503928e4bc9e2269ee6256574bd6b6ab449435481e89b14894159b61dd5fa6da6d6d494e5b949532bb8468b30f64d2d3dfe39a37ef3f286a987c33e988efb94dbefdbb8481d3238d29fd7fab3f7daa8ca9c4b318f25e51414f550e2985f706562e11b266294e724cfc8b9b34074da0860e03c0741e0f2f98bae5ea9426c0af037be286e16b18979f37005968b1a670c9ef0c20a3c65e0d8729ed918d390c57b14be5d847114e972f993e3e6d257ccfa50c57bc1f9e86ffbd63de7596611b801bdb2f5d6c2e947f05f64e8ae5cc7eda1cecf3e2c61028830044201e6b6716bb9a22",
    "a0591cffa5df4c6fb83b6d62694da20566e5df14d4122b415bd943970cea9e7d050a86a20c8e3c6a9ec59a49d3a42a0745e820b04220597dea42654ecf5f1048379a167daabbfa2618da370efd4a3950a11f7832816c37904c2f4bc157a2825740d54b6720b400a6c3ee72b0519c91eb90e0e5edb2e13d02546ce6e1411b7291bcc9ad2647a644a834d89293e8f1be5aa405a7dc08f0d4ba555b163dd626e0a0cef0eabf29840f72521a2320b1cc3a0712f7837ee924b0a35982f0286ad4d5fc7817d2dee7829c1735723fd2dff86513618bdc50fe7e6903e3deb3e4122aafd1e0363a910d3b30ce08a3a8a9792f9aa20bb2616e35f67829c22053072229c4a860cee2904797dc5564d7c03c8e1d0286163411534bfc19b13d086255cd160172c3f5810609cd0826be998acf8c558ef05b2936c70503f473fbaba2df59eb40c28617d0fd349315fca96fc888943bc276c6313da25915d389a242920b9365f576f05d18ecd2d3d00c5d476f75e550257b03666f0fe8914f3091f40e921d8af97a61659b3bebbdb1e6a3e941451e9d70d9dafc19f520420ad3a9b68d9a2c1a89a3bcaaebcb585409320cb7a363f7de54e9fd4ff48370b673546ee2a916655fc8d9d711f74869e843415631b870ce8a71f08e9ac0158545d4f2752b8af6718047cc21c7dad4e48ad261b6bcd4e2d16036b4bea97590b7357ebba957acf437097f4d619fe0d09fd4f3b6970ce2e6abf575647b7711b48ea85700e91308e56784cc70353df670fc0ea0dc96ccc3d4b481e90a9e73c4cd52f9e8c76dbdde65674480e68f625fe1d91997308996b08cd33cb3a07a9839f3fdef7bb784e87713b4ed3f2c8a2fe77a947aacfdc7118c94162c9a508a45941a0a4e0927128a1699c4bc1b477a8ac041dfc515ce25958cf9a514dbf43745417b174f65f3ec976c69867bbe7d74b6d0976ff9d58f94f16eee689837ee4358c817cebd7752c3cadc7e1af2c0103689ef7758d4e0545f7735c5095a340150cd591a8e0ad4188a2c3e5e9bbe6be532e6040434db6e7c3f93070467de38c43c08417c816067e50c8499d1c2b8535cf08f09a2e3f1589691bd88ed7315cfb8a2feb3aecc9adbc0ae4ad78e181ed9b02fb4ce1e6aefcfc4b9a90b08e93e02c7971cea3e5ba81612873f8d9b79104b5428210212edc42edab2eaf1e2843663d233deaa2b7ef60d58175b95430b57eb7f9c15f0b44b56dafa2334f8c6eef22e04517fe7beaa308c7bf005faff3d27c9255c20ccd57f1f63564678d2041c351d66c28964cefd4e30f21ce1c6a248034ece24e17582f0c329db1acc36ca355031afd3e8d1e8df47667500bc0eb47a7dc511a3508614dda96553954841eee9e246609c01f59624ac437af647fba93482d6fa943278e47e3545f5f44339396d25cd461fe34de3dc1ddfad0f6046e1a55cf5bfd3323cedc7cb1293bba6a9fa98f32206779960e460c394134b587b228b2092de1ea910daebcf2374bfcc278a440bc13a98dc65b9b7706f9ff930efee58e2a29072c5e643140a46d23712e5023df4f8d3c2bfd6eb237076c8de09f0e6865d6a0aa22b0ab4d83898d980b6926675f21a6d4f1e153c23062b75e8cea0a13b829bf92d32d2edec52afbc028b1a74d37df77a74d04b5d807b0e2e63ca6d6073d1939cea940c86d1ac129e406fb46b58718ddc48ba12f47ff23472fbee664c77448e096fcdb2b143fe32bb160ec50f4b0e76c81ad46d39729f24880ef08eca0040c5b14879f681adbaff86a663ea48a8b924470acb652d34d0820ddecae3eebebf95ba657a8c56fcf7c022b0b36fda315bf40e8fbd1f5a3f6957fbdf7fbb05fe531ca0c170c54016bda05d77f1cdfd318adb33eee4857bd063d9aa79c26b17315ef4de6188a6cfd0516d8bcedb41e1f0ae69ebc1080bde3a64063665ba59bacf6cd10e244499e89cdafc036276efdcad8ff202ebdec7ad33e687f12ef7aa18a6255c67f026401285ee3f4a51c6567da3fce0b93e8ac96a3723874842706e568c1182954943ead03bc5aa25a3d423797fa458741a78d15daf8302c78fde64c68b7f46e16eb232c59377d9f857bb16d3dcd77261e941fe7f3a81f8d60299355ccc4d15bd132be2a148e552238c6fa7aa502f4f1e06aaa6ec19605e2ad573fbc166e226d447251dad144bbd8a5a7c5a79487891801660e4e5eb2300524a9db2c9f51b819d118f35462ea8e6f9b669b9c52ac2b3a653f6f5d29dfa8b8e92733aa43997765c6c681a725736cc9e4d095dff8fdd830005462c70d71861aac80d0827c2f7c92e108f04f25033d5ddf268796ac3c561422602e7c8bf2bfc4c396b9fd46e388743ce585b10da6e721c0d69055fe6639a25632f78eb615b4f0940ec7cda4d3057c52609d59e19019d63193993b7db2ba6e604e41de9715fb37e5d9af451e44ebe56914105e56f1a75d3634a964406720f55f0ed1bc8837d8d97329b754f6b773dcf5041c4b4b39abb14f281b3ed272d8458be1b11dde20e0ca71dcb498b6f62a83a574d8a39dfe477c12241d7b48d04e26e57827abd59e48dc18e043d9694f44035776e8d7d31582f9065109e917d81b61d2894219305ec97abd2e5af20b845012c1dfe9ee3e05b27a6056f4389959002c14a7ec2a55afb99fc26e3f0ff7f42a1eb8cce37abfac23834558ed777a00ebfce4e38e2ea271e10e5263d3c3bb119ab5fe3f60b402dc1ddfe09885c3bb42db593d2adf45d52efdceef2be81af3da9a5df7b3df79ac5475d4ec52cd7b06505d39efccfc3de0872246b4d37aa3dce0748a64691dc0d5722b0361cdfa5ac3127a2d7a6ebbeb00e3d03d07a769addf90b8bfcd9d34de01d63d444aed414926e62c4ca2feacd5a767c1ed5cff8a9024767da1985543ff3a2fa1b491ca61a31340bdf387b918a140426257495c375d22c8b4177662a2b7760cedc24c96954a4730682cef7e0fc3fb1505852027a7627d483db155c9490150064d4fc7e0a4cfc1d010a18ecf697e797a1adf6fc4942fbd1ff266c90926541f3ba7ac0fa0d8893d20e44bdb67d9416a6426f9e35181f3545f36e5ebe2f93962bad7be21e3ca3fb1bc65c15b9b716d4308fbe0657829d5256ee20e782aaa087863a211459be1f0048652bcb743326eacf1ffaccfa7145146859630285e8f5f30a124dcd3ab6cc65671a884380510d5b8f5a9ee5c57185ebceeb6b35a33074ba2dea9a963afa17343285195a5b1bd8c6f012f0e4db6b6a6b905d3f22a59d92d95fa980cc3998655b7e76d27379ad2890db9042aa0d3bc0f08a2a0c6bf758faf9c124dd03e6f3e88191f709ba8822cc908d2e14d8323a9129aab69fe69dbbe207239e81450adfc66da43973e26603f40a362c14f267bec27a8470812713eab658b9679e47da6eafe33253b046653c67b6b6dc8c0796d9df4874ea20f12d28558c9c028e12f79225fbbf6f9121c2f81ffc29e89984b921c54eed897c398780c3515bb198147743f56cabde0c5bb87ba893bc9d73158fde40b7951e1f399eebfc123eee2ca89b9cb44a2aafdc7be24b186c1184e371706cdcc936840e00cea4e5db077d47b62137b951c06234736131defb8247465939d3c0061a0be913a82ee8b33f8aab35e425ced88238f512274c62e26b73d9ae79a5a838e74c3d0a756f2e1a96910c000aa7f29539879fdbe5eb5f0317a53dd953af5efb262f8485de67656ec9d2b30b5362fd2f318121b9313fb2d33b48c5687102221d3b73c01c019f187cf997221056fda0c11ccfdf79a8f4949e94de2bc55986725d04dcc4d493e98ee633c80c64cece1cab2ac5659ad06e6d73e5dff269396f802d7e61532b2adcc3ddf61b1fde604e5a0c9c649ac2ae3506dad00d5dae2589ac0b455296e2e9b53881dbd7ff9fb64c91b9c5dd095a69f4bde77f103511b629a2ef6e9a0d5f582e301ac05e5d55b1f06cd39e9ba21dfd531abb51bf3e2c8d87df531618e6af82eac55d528518d44155ad9489b205d72c69048901a5de5a1d8c3740c49519944f8f88b83dd110917d24b9b2eb6931215267b7aaca86076980ebaaac8b1903aab38e95cd68d1f991dc922ea650038741eb8a2ed31f58466751a18d48165db8516cd5f1be938d1506b0471d2b812b9bd031dc23e571e160aa21abb438afa6f692b9a47330fa6e62ebdc8aa25b8cdad864b186848bd8952032e9e131980cf600d8026e3e4f40c605de2ed3d5903dc79cea1c1b6a7f6a9b449a8143e2ee0be28e643ceaf3b608d1367a7397192e5a78db48053003a60b13eb86fb0a8f94a3c1a20e76ab755e0b4cfb1007dd5218654b1d12f2b9044df94bcf38fcf9977686634b72b54e37bd33646f85db9fda258a39291bf3789fc219e576fc4dec5e0147c21748b124b966797d56c720fd7840f9c220bf03ca9c9f7a6756e47dc1695857077dbe3e3c2f90682bfec28dd3a19b1bf98958712fbd29093e0971339d893fa91958e26b8b01d57d7f3f1d5b6b5d4990c03335ef67639735be61a0a6d251dc98fdff012d374930e14046e83dc07e589cdfd867bae97fed20e1b98514d8038f0b46dd245243ac41d6aaee7267c97f250e23e4398ac89a4fe3a1d9548be8d86970959399949f115900f12e05a27e5c2882df584504ad0254e5e12fc63855d7f8e2958978e416fed10a52cfb8f38462407df482d3170e92cff509ec9bba161989327ad3add47be9449014992d4d9c230cbc18537ccef29c21e5e2d3da8c8c7f20d603aea464a055c3d411d18688a330244d7d38fd7ba55f06b2a1decd09fdfe0f45572b1564426543a027be48b2499d365759757cfd607a5f32021ecc9570fb6ba4d0f3a94dd3f7d0c242b3d7e20930b19f0d571240b6bbccc8ce359d0ec2b3a2d57f3d5f4b92a11b51a53e4708a58de5b2a964c39cdbc849575c66af2a4bbf9814be6818cae246ec31d33969f9ad33f12808df398e2e9fd9666120d8ad41b2f1c01bfa2dc8dfdaf223fa18d73d02bf2eb224f1d2ff315811b097cc4df56b28aefec5b2bc24ccc73f550acd5e4cc9a2bcd77286db2e98161e4ca19abbcb77da6219bc5bc4df46ac5880fbb67df6ac288573b0adae464dc9b8a93e91493f28d29f3ba04e99e389130425227a5c95fb9964827c510759a4c98aa3fdda580d1511f64edde7cc50bdd43003a0f031087e8ddab6f762a111d18026cef299cec795d25a7273ae26a38997c78373296a1dbe7ed148f52bc8d4726fbbc3f223f4ee22638f00a45998e5c4f42797c9761d19c5498fcc47908b954b3ef508c88fe8f113a07a60318f33983abf791fab53b0e28dcddc1325f4b894a91266ca71de06df0f71f33cb5ccc1245d0b273123457d5157bc79fa653bae05454812c53d709a99bc0f084f3b91d9fb7a0beb124b8ce61cac73402e41873b081bbd50de50ba09c6b31a693f81474cb30640affebb43dc6a4cd112cac18431ed13c317194a120c0d1ca4ae018febd656026a56e403516ed54da76fb4821cc9581ace4950315ffa91f1bf331aa98374fc2612bbb7d78069fbb828b6db5d6c07c0d0b39f617e79cb896f4f14bcf39391435d6733e9140e6fe19f3dd4730c4f928bdf35fccfc6cf335303f6931a74bb99e72e866cc4e95f028d344e28edd7c370b75eb3645869e64d6a01ab7df67abee47a0d0ee07fc37194267c48e520c22caff592b6581d0edd8cf0aa8ab1514742a29f709928f35d60c8772f5b00f84e09f14f8341c0a5a693d0034d3113506b3b7fd958a595ec69cfa5879089e38ebda1c288eb14c626da578c49d079107989efb2c5367465bc29c22afa91453a83b74397c1868635dea1e0ec48b8f5a166f10f4b60ba4b143f80e45265ffc61cadebeb7e406d209b536d35dd39dced7f824c6dec9a40535fb69edc70eb3136938bd082d339312c3534c71c801dfd20ccf39cae60e6d7392e8b5cf53d9bf36ef89b04016aa004a7507d6f127733b0b3c4d8518b85d2adbdb6d621911272be5735",
    "a3817cb68ed636a771b462f0d0d45e9c4109ae71dbe1fe7724ae7ac87241da53f86de224e1202cd7154b52d9ffdf94d5124fa1ccbcfa052d7d59db8ef812d8171da1aefb2b5a80bc960db3c2f6be061e04c1f5e83f168eca667d68ab94f63735a71e77e9101aa56b6ae98778398f311cffc07bcef392fd194e9626fe35069c149270669e31816ed67e1e1956f19fb24af3674fff8498498d84f82a8a90c188ad13f673f3ad76117707b625744e1d989ac3f3640f4d738ba5f81aa0c5032e1771d9e91b200e1c4c5e38e1ea752659790e3ce9ac51e665812fbc14dee5e12d74b7a759dfd2e66429548c58f14ffd7266582d67fc531fc492ee6844dca4e29ce4868a4619cb0410aee675ac5abea9d938717cf5afd399e5088d6e5b61db4238da493c26e486db1962eefdca81a025dfeed877f885d7767a635987cb27d31bf87dd634aebecd7cd190878c5bc1656805a19f21d7990490411089eb9153f8eb88fab5e58efd6650730771f02904bb0b4786d6ba4fd782d323155de1037ca13adb9b828a5939392b258c3afc7efea1a1c752d136086f5d3781ae5b166f934e8e34ebb805f6bc45314ae41eacb4c6c3e009f91b39259029c24d6dfde20b04ba96218f0c22c0ed019dea3210fb0fe417c9e10630c4b4aa4fedb3316c9cc15318d2961d65310353b248f4f2cc8030b8da2679dcc2340881578d620df6b92ab79961dd767b5f948e0a3ad2e9ca0907b736994c769ab033f81c8e60a8789d6ecf2cf4564dcb635edee919c79e4c79ed1d024f96e847b9a58ae330df74a8d989ef9d3a10093ebabcf579c2b031a546b3a849b24d26dfc4cbb45031610bcf4e8d0c8be7c8c6607d5c1afdd1bb444a1913f0ee1d2ea3f82fdb3dbea31b5cbcc2bebe552d5464bdfadd389b79c079f8b2db17929c109588396d811c7376587da56938d18757fb3c88bbbd2bb4f46fdea3fd89b9194b5ad005e4bdb821d34d43f6ee5a67820fb94ed63444872bf1397a5084deea66a6962b3cb5d394f6ec9aa0070477cdeb7b7f05cf0c525d291909960bb3c67dcd33ea07fcc9721b5f8157b911feb91cf6d271bd4812b455f3f080f09ec85b53bf73b2937140c4eac7f788e6238d7d9f5d6f1a4cf561d7f7364294c57cda06f6206327a0663b7f1bb3b092cfee5b7ff91e2087a07bcfd635c1019d929e08cb68e3a4ca74334007ed25b89cea7876403ae126740cec2e55578ed05ddf3a1db1cf5b1fffb7006ca1e25169b8e4318946a86d3d8e550797a29aa53917f59d92853ad272f57c1c30f152199a9088af022c38ca776502fcfc0ba4ba7ae8bbd0ed3c206c5c2284134ba3ec10ccbe2bec6d5e5e47d3848b3e100521945b4918398d0916c80187c62c6944187202b77d2173965be8b58c6618d9a64b1ad365846db2e0971e130fc328dd82156bdb7f0bf8e189ac0368731982d9888f489124f5f9f98e8f5919b15294ed936bdb93169f3c0858beeeda519667c3716ffc7dd4dc8247751e99252512718ddbbf07b3fbae02908b3340c66377595c92b143963c1d31873188b1a536b318e95e319294cade2b1a46e317171b20eaa0a7f706a6421b80f5902bd11f427b4e02f65e8f941fcd2e72a1b9383f9397498a42dc1c6225e61aa78b8afb9add11d2da68d6b8fdf98a2c325830fb7e74848c72e264cff4a0268112ac47dab30c454f3ab8ca5b67e15940ae840bfe28e89af5fc479602c4f8221809d3edcefa735eda66117c51185edbd43d24ed12ddbd098ecf56775c41b0b6012475a50e557020a51616089d5c2e40cd1012e0ecbfe28a4ab5c146e402991538267e8ea2da6f6c9b36a5392324192dd97d19b9a8525ce762a58b0b4fc35ed47f73c65b0c4a28ea1a5cb6f55dbf07c668c1bb06df9a31e29beb17964dfba75f5cfd3a63403c41aba3edd2ee89bfa026d3a00bae7a38df51adea98381f371e0438cd1c922abdf81cf0c4a24fcd7fc745ad24a136f03fd484102ca2ee925f267942ac8bb5c859249636c9edb286a256a2ec4451e2657127f0dfb1dd7199e133805c94ff8db5c0edcbcf8dfe7088896c4275932d9da5f5a9a0a3a44487380e5650a952362598604134956b69be6352563ca8c01c7dac9dbf612dcfdbabcc49176f84e78ebc7f39ad271f5997bc7079016cb6a2346d6b7313674ab45a24c3d54659d8c17497d15acea7546e31fe2a3f5ee8c67268ca80193de1cfc9a65536e748314af12a09a96ea07ddb278749551344fcc9bed9e9f890876eae9dfa9b802192309aa8a9a9a6ec6e5afc36b890da14a1cc3958af21bad73005444dfd7694417afcf10ac9b48525dee74577445c913d1e9606efd359fda26122116c68a67c2a5d079292f2d6c6e74132fe262121b3aa21d9dc17d193792059cc315445f30c6d3533381a0f718f97b8b7e98300340fa26a619f76ec9237c5b1609d287336e2b201be18e27783403732f2e3e705dfc1303bb53e1414da36357023c775136d7daec509da011fcae179ddc20b2964e822f36eb276c047dc2b15b01df1f5aac8d347a6593977147034b14ad7e2f088af6846eef897bd3bcb9e2e1fc72b15c0d9b6d01f11ca90b998ac2f301956db1b41dda01aa6672471c3a8976b5ed70fca78c4d276ddabf5bd49744da26fea623f71defe204bf1b9efe0b7532d49308a412c5039468f6a460b113f64855c3dd9aa1f0c292e6ae5e11919f4fd682f30b3e28de2cb4fe5abc427f2f9011875d2ffd00b71cefd35df85f05cb3f32311fa0748aab32db6b7160ca709a81c23eab905fa9a32ae82647f0e1d0ffd5c7f0a745d4f50f35738ec404833ee6589910c8a7df4eb1cb8ff98df4a59e86b0a6cd8ddfd8f800c3882524bd8368bd7a25e886ed763dd7e43399250ea39c71aca63819e645724a2550a3a392f943fbf78eea8ab8490956788a8bb2bdd778015b84fa642a6e88764a212255b782a7b53950c6271bd609d7e5ce4c02e229b460270b8780439864737dd63bf3a26519a2db906b4473aeb38cd780e315c47f2b499326149739c341150a4ebeb3de1de10c71adde958255bd7ec6b5bb8c67668310d8205fa5604c0da2a4111d77961e5729a6aecf2b3424bf6ab1340339391f7097f2856d580056b2b3ed8c532e912c5d767961c752784db365f07cfb6d6f9cc0cbafa2253125ae16ba073ecc09c652f1202cc83758d3d29db5e7cd64e5fc886160c62e1aabab7e4dbfbb737903c3fbafa8f639c2b85d20b50e6dd4bdde5e5e26e0e60a4377b1ba3ec07759579af38857384934c7bd7388f24bb9b350323c9e4744456d6678eb47de49b20499fbf39ee587e67f11127953e993013a9bb6c8f1fb1dd26c87f1cd0f0c6813d26705af4a44b50cb5a16b5902334aa878316294e6e20fa42ccb17382600f2af92aef0ecdd1cbc17891e84cd60c846ee889112a4fcd3244f8516fe73ea0f5006fa55c5fa486765d15db8b72725ddec87a9b58ab1974a230a16513778c0996534e80f6274587b0c5f3b725ff7f483413541f51a01a7dacd6ab6ab4c9a71615c5ad251d73965dd03eef819ca02725f9f6d4468f6dc828982996fb5f9ef5fefed8fb8b13cf7bd4a4947d395e502b1a34aa6ca1bd1207264ba8016a9fb68cd8987fa4ac89cda83ac7caaa248afebff8edfe4f870de0de571f3c1e80282fae5ff5f213c3bb4235aa17416ec6a7f96a27f73aac9792b51c193f3686c7e7be07342eda7b8e54a7d96334f7c370d73cd5836d062464f6760d564e0d7585501c0dbcc0db3fc1556e161c9e5b5e5f10bde0387e784f34d111ac8045fe3016829695e81095c3d65e71fc5d89e07fa5116d221df213911806eafeeb6e86ba177f109d955f93759098bc52564aaeeb6575f824ff9dc19a22c22dc4c26bbb1e71a587681e79d445ff3e10fbe26b76786e044752b25093bead1a5c2e5ddf739263ff",
    "f268a8f342be98d5bc2b4a2453981d2b8fc9faa251ff83046138e5c14fd18d2ecaec54bf69cdd63a8d073135f6c2f6fef92ff04d340196decb001a666f89f4a6cf5656c4bb727b008e9be0665f72944f16100cf999991bb8829d20a94839e7d1afbd5c994184b3e5536c7585aa92862b274f555c8d45793c6e25ba12314f3851bb426d07fc6ec54beed780361cf62ca15b6b1afe533faa1c27c60c0b9e5c3f58635b9f7752e91c82acdd34ff0630843082ffaba893325bccbaf5e14954426ee1555d9e56f7ecad1a610c3c22f9af2b15e12bb7553eb094a1997cf198131fcc596dc44da0639b0af43d364c8b588790c6ee3a28351ea6f76fd4a62451f242241f91846b391119fa1085ad9c596213597346568db84ff664cd56ebbc397a182cca53cde7fc5936e8aa8077890109596d0e00dab96466a534902c2734abecfcbd7476a4b2050210f3fa93f7508496d8f0264df632043124e2e8743bd26107ebdb1f32f683a4fee3248d6a6419f4075731f87f3cc8bf05ca5ffe13c855e0994b752624fa35bb7c81f2f332757e4397a6f0dc2a54dcb165a2489161ee3d2ff079dd79e6cab27e1650b77a5a51ea880797139f183e9a701de7767978d176c32eb843bce1238c99588a5664b6b0a1c861025675826d578ba34aa52880ebda7997f5a236824966b963b7238f7cf0133cafcc1727862a9e26b43c55ec8cd8d6c99350f587ab5bd95d6f2fd5e33cc1d938c3b2c660efb52fbd726402c7d380f53b9b498765529e06aef7d988f1b93c8a9f450913b0b1c6e0ea338c85d6f772aef3e2bf3f5d11f9b0d73b330cce49c5454f5004be772be4f02bf935fb35cb680c69c0962e9ba0e263c58dbedca663b06524e7f0aa4f389d75922795fc5dab3362d26ee96cad6be6c984bf66aa7589e8e7ca8fcead97a2dbbd27fe8c097d3aeb7e001b73416a83f01c210c829b80e9f617cf0a521892b2ba011aef5063a3bfafbd824623ac8e771b3a6cfde0621428b7c8fb2d6ecde6397a92f1dfc08d65b7e368c397e9e5a326e962ccf25ddaada6f9ec42cc0c797d3179bf7671bfb76286520c64f55c68a7baa744f9299b18556039e519049c6cff8b8b74110d412ad100d6040665536fd4386109247ec8e97f98ba4dea1326f6d9bf5c5f5d08ebdd1052757f8a342459c58b90231d602d94b6b75ad6e47d966976a572e115a028261b5d40d4d4236b3d5eae77cdc85584772c9d1c76b6d2ff36c752058701e20731b8cbd8c4e81ef600a00c9d63c6f8fbed4aa6c9eaf0c7567bddf4052e3a8cd70f2a187d030dfd371f71de0d8a7745b4a5f8221bf91f77a793d3243494fb2e89700feee40b4b72bb76d6b630188bcc190f0f65b4e4de66322830488c0a86d7744b2c5a8a286bb3b2b2fc6248d3ad7ecc8d522d384ba3991b29dbe4c5121ced05c0c3c33bbd5cbd392fb49c583a1024f7c1d1659316931b30a9e5d8cfe452e25d3a50cba92ecea4c33b3dd7862864fc7b5a280076fe324a2f2b630936f1b2cca5345f66430b57f7b3328e8ddf8f0ffc56ad81695186af3e6082b451c762fa0b340bfbfcaf566782820a8698cef0d43c94bca09fd07dda4036db540499c583f74201bbaba5b22855a04636cac1b61f0a2982a092448168c63aed61935f3145e41197b3972065f26de8f2f0224e0c52feadc52c5aca55948229a3c67ce51b00e651bfdb87c8b91b3f5113e99a1ed995cbb885ff3a6644e031afc43baf3eba9ac95bb426b3d4bf13b43e6beb7f15c01a71356e7cef324229c5f32eb6a53a6ce58a0c83f3ab8f1b6e06b6bd51bcdeb7c047e6dedd330c6dd1aaf0e962e5989491992dca5d2296cad9ebbc30791d34085a9f19a1f8b8778144468c4ea078d9cb26610125e0d7e1d7302fb9877a57d9ab12ec42b63464b88f9238bdd9e48092663c1a942eecfa3b67ef3dcaf29a23187fa9827470d8dc9e4474f6bc51e0d2d96d641ad5e66e74ea9ddb524ca132d20a240051413b8ab72732f1ba6d18091d22d3590bda32c9585e2601645081d68163129a5c6527f86f6d1a10488138de93d6bae09599b6457e485dc2eb0e4b4b42f2706ccfbb6966a236e0e7248998d2a1ae4e90b11aa10bf25edca8cfc388d9475e7695dc3203d5b2196fc8588fee06c4f9f66999fdb5ddeb8fe920990f45e71ab3cdf597b7d10bfac922637259c03376278726acf6ce1e8e27450d444a3980669eb286c1f058f4e510862a7db850510c727e09da1c78f5d19763511cebb945dbdc7992ecade927533591e4262119c3c25e2f438f45f0680fcd23b75dcc39107f01ba3603945cab1b1905eb5d49c3332b25fe8fbc36c5025116f0d9d9d315e64de0b56fc70edb9ceea38d0c6059e0269d09fc04d19e32a8b40745e1d55f3478dae083802cccfe8226111dd61823a496284f96d3691e794e05c95806998139425ba79b8d48a9939db747d92fd019d1abac08bc42ce5bcf78ac04f62829b26c9ddbea489c41547d5504dc06c58bb1134acc91e95361f4e39bb5bbefd96645392904b686505f26dc48083c9a0da74163e2646df029abd60a0a5b04d4b35c9f269b719fb0016711cb8ec208ad2bc3d3aa88374cfa0ad219b25fbe8618bdc9cae0045b17197d3d0b916fd21bb37db38abb46dde523a3e1948488824286f79c4a51a3b5860df058991f5ae19d82eedcdbf068ad14bd6fab06c7f4a6fa11310a248a082f4c5f1b8cf287524cffc3da8eb60d880783a673aa01673cd59158accbee53238eb4f8b3c899dc35b19d0dee1fd23a0c9d9e3b7cd06343dd93bd8c69f7290e18cf1f93f2def2c0c525925104bb396eb9a76ce0a7fa98ed2eaa6231d01333de34aaa3034c2b083f7c31d134a4c8e269fc418bbd6c221713fd5f38ff5944b057c94be3aad3a7774785935adfef6e109b183a52e8b53269b90b89d6dfdebd8a823dca73962266985395f4cea35e4f58bd5f6e0e8dcc2ceb5233113ae3a1f1904d07068967338e1c1d6cf85f417d122eeeaae210a246550e33410cb9d35eb97e570bf933740c6338819d55630c2463f2208e1e4f43b7748ff33b0986d2320026bec5975caa4a4847a0b88e347468eb5f799e72a9f592e7b4d63ab44f006e7c61ccd5df1bf04c7ae533ed7a57226be11ff8f95799469617241e229af31e3ce84ed928d967d760b09a7d6f0b5e889f2be9e6c22c5389a5b1ef6043c57ad8a060dc87eed1757a8b0f73ea505eea7b2bb3f52c8ee0fa481c8dd4d173e66dae4fd085d5132751a575061a1e7aca268651959e35daf50d09f6bfc4ea67c40f3686156033a2dfd7e8024f3dff85bfc94dd25099db2f9b2fe9f37701036615c055276822bda1378bd0c1a8d797ee4686b75e4c56d3195f3b692b7ac981d3d53615fe55ec46f5ac454cd6c9f44a33bc672542167b5a45ef821e9ab3bbf9421774e1d018c4ca2156f09e4c094b94f633269a2ba613f4fca85ff7a6b002ae648887b5cfda5712e7ddabab6f791086a2e4b3dfa9d7c61867eea6787774c73a4d919533227888faf7a0d0064e0a9d23b04fb9a03fc7b8dd9c83cdff0f67f46cc5770c61f2f101a8e530be9db0dd1615504c8bf01cf9f2ec4968fd3b08a8cf94cba5f6e4c6315c600a289aa93bf4182ab7363f8bf227014ebebc864365956616b9524698ac2ea98dee6800d4d45ec4be8ec3204be8b3e3a3cf93893add2b4bdd7ede4becd0528d7fa553fe4d93c475baef28075cc68c2cc7d5a88f37c1284f5ce16e9861fd63f7a31f8b6ff61f8abc4477f2f8aaf84ac449148b4df645ce43e365ee48dfbda264c85a48d956ca52304f3c7b7f65e400a973f8d45962a3224073fec81e449c220a87b70878f28dde15e18a5e84384de6109411b31835c9257cafcd935aaa3464ff842f24213764fa7f6eb8efc55b1ab0927fadf165cb433b3133d4fd52763fd3e3aa2b2d32735ec46a019deb11bd1409903f066631940c95a958e86b7858d14ef1fac8c74e6f4f07dde9d51f4e01f3b1ffc4030cbd4c883bc0eac10d2f563789953e889b42a559d084f1affc3753f4d3de8cb2f49fa2c6fd67284a638ebe61efffcb14a63468c2de8bd9fc09bd9b882262690fd5ae3d2fd698b3d50f670b38260a08ac33d20f9ec2b68af0801f30340d16af8b64c94c5ef373bb9b5b102895f67e5dda60c218481c46508a27b57d325b2d562d281cf1c524fc3a874f2da3d7137290d8d71b22c96322e6d6bef6fb1dc18f493184d092ea4faae917f123425e8a2a7743aa052cefd0b3e6674043dc7438b558e217df51d6a4339f4b48d037229188d69dfe006abe93ad93987e4cbcb9ffac711556c9af18e305b63022090b7baf05f0a02c22c48813701d6818c3ab09b8ec5d3f",
    "927c39ef4a0798c55037ecf578ae9d0ee61147649d2484a97e3e96f98107e00db517c167132d82c8391aa461a5ef25177460456399d94e91a74da560d6b86a8e0083c557c22b1b8cdee47a5bb97cfe40b777e6036b951fc1c206e3bce822807050c5d287140833eeb1c9846d16d4a56a9284180c84bec1bb63ea2494f384b9f3f72084dc5dd9ed72cc32b374a5c773c3253cb4d44ee01a2f0acc00a5c0b34fb65f99d6e3717a1ceb55729fd404ebaf3dd95e347f9039a9c9dfb40aacedc55f48184a0bec97184c3f3704f6df5118bcc241c6fc752ec643807759591f79c211fbcdbfe5f472d1073cb20cdebf281dbceb6cc33a257d53cd19cbfd106c05d9274c21db744042d4c5e629b4c6de0000f37218d2214386008ba60d5e453259794d1fe1e14ae05f1bc4cb5411b6f6ecb372188a98a882773e8a6db877b335ea8e81ed2714386bc2830a347baf4ff50f596afbcbddd7b56b470de4def5e9ae22aa84d90a1a1a761a56b4d26e32b52ef1700205bab639aeda8bee180c69c800f7e91f8437cb32328882914a92dc11443a53774ec913f68e95e8818761e62b2489563b5382a14ab014773cd2068a48c73d429c9c9be8c73f3a045705d00feca783b48204658e3270db282ce8b184e47483844a733c020de11d13685debce21850d019778e8ef2b9d3ff4624e3aabe4fa352ddd6450285a107af07d04e39ca63abaa6d309d956ac3719c2b9d0d7954075f1c3bc4cea42d052cdd6ac958c16ed92a9743d8875a7412c05755fa27141f6367516c51fda8e6f3179b79b9896ff6a3ee3e722cbf0463d4002db4dc95fe517c954926619c30e0a00f4154745fa3ac4044140456d94607c25be63203bc1d292de95849c10b10a269f7094a9e418ec9c92d75ec4951beb27d215b395fffc7a1e516bab66268c4656b9e9a521a3bc61fbe3e1986ddf71eb478be13e4f366406babcdecec10c950e7321cf5d77839a77a54aff4fb1b49c861b0a01a58ca6026bc2f5fb674d94c129f7eb37465383330b4f24c09311d0c434d2257ecb0bb1c0560bb22a8ea1d7284b9607177dc61eb4660b44bf049e5d2c5e2093cf228da231a5b88edd203d21a05ac1be1faf7300b01effddceccf9f3b2f1c13478770fbfa6245175b9d65ed3b5abb7cddc3cc2731464a59000e515b646da700d7138e1a1135194bd20cb909450ee0554c77c9c7d0040cd3034c50c63ce84262fef33ca4d3e3d43bba0b706e9e7d3b0e4463f581bb7cac7ef8eb4da27258d1d8445c010178f127fd11e6d8fb73a0de72de8f273fd19796125cb7303e9331f228e1944ce0dd977aea8f42adad1e1feb2266d18470baec6627133d02aab96a11e3e8ae26da60233c0aad165510da94a13c4d4ff157d7799a80a40fc714a5728dd0319a8ad6cca7a5ab998bb32704145b4abd7e524e236b81e26f0a05f479ccc01a82bfdb62dcfee7ac173c15c0df01b226878b97bb4ea6096c4ce8d4a6bfdf5a045cd5e6fb118597379c81582d6c30adc25acfdb4d92a0b5f96aa6d6a6b20bf92cfb3ebf114a44f41173d60a17d659423d0f547266f613c6e12ba2b5b421cc55e70805ea4d032bf160a59db751a98d2a68af243a7acc7e6f77b9db2cfe381b8d8e91f95fc7b1e53aa5f3c5d31696eb1ecd4b767fc025ff6e644b97c1aa83fd3fca1a27ad4c2f02ff7401d990260cfe862beebb51e51bf9b5764a46211f37efb16858308c6807c4e92fa24cee5774b5b20d9b22b5bec7497d1569fc780ed4983f5d9f236f9f830aceea33ac26ab7d1a68d4ad9d714c0352fcadbaf1a0109442a675f5845ca8df6214afef4ed0df1ce6e75731aacdf65e244e7f68af09cc21800d8829b63f402b962300dc157c76454565c3721b2e069d35d85a26270fe40ecccd3f7f2bcc53b5a477daa0c6719c2512615b5d56fe549ae00b02254c94cd5daee318fe705395f0643a95ea6e90549cbe06293afd375bb2e4912f4470c0421acfb5efe992a6e6942f3564836ea218112e0d12a95fecdcc99905c156a6c3c17e0d0e695c7a8a235cfc5f7742268d8db88b63b40f08e5e29b50588b1be1ada98a7b4497f20444d6350da25bf6f48e038cc8c56a06394d09605679d5a199ea632cd6ec4c548a07378eb717d7cf170911f8d19de9f7749981c29c3818e03216fd84963fc01b1cae87cdb74304e77e5a99ee9a8e074d265db4387c5c6e148d7e203c16ac100349514e2a3f5d0f2f5ae9846044e412def10a799cc12dcdef286bad5e67b0231885a60861782d264f4f04ada14d3014fbdeba8235b9a6817d590039c12c5324768a47c8e0012e48b0c12dec86cbedf2431c6f8e51d5d24d8aa93f46106cb19125ed93bbc534b828eed22bf150f0a8299ff2814bb7a14e25cbc892c53336c77da5ad974a02c4aff8aec1e8e227ce80b559cccf4d31cba136b99646001737257d0c58722f08b86fb37f92c7f8aca0af918cdcc5d1978eb8ad7b36e6c70ed5518ed234ecd100ac642433c2c37fcaf7fcb448f9edddd133ee517e8f47889134ffebe293c74770f51334da49543c3045d6290325b7ed5d2b6e11bb1783376151f0e3c130b1d0c8f6abfed02b6af1342c4123c4010d95a3d1312fcb0d485466746955bc8d3078a90d1d3291264fe16b24aa9e5a9e7d10333eb15000605c14629929d09d358720936921ff465a04a2d7d3a4ab00ad3144839c2451b2d2bd5660fb9c6996af7a9ed8bb95248aa62a8712e19c20f5526b0d794b174bfd9664a7823efb6fe01bf59480721bf15f029643353beafb7833c9e9b9786657069d6cf12a2084247147137eb25a28f5c492bc652958338e11951db5c1479861e44b64d0d11b6fc463e8b86146f5b6169abc61e8f9f23327cfab753f4ad3f0fd800422c0190e5ddc48adcfdde7b481bdd04b83353a0d4c045fe249f798d76bfe581d8fc256f67b6e414dab8faa0b01dcf783812a6e77cd5a8278aea2847f054f5f3e27d088f8beaca03fd225bd290638225ea3e87f60df1a16c0b6855f7aa3ade1950365e374dc429f49b9edd8d148525cfb77bd1ddc0b35807e39acdc517e4667cd1df0dd2b914be4d057530b147dc8c65ed4f31918d54deb2dfc5209bc31c87efbcb97aa9d78587472466316516fbc744e3dd653bc5e1a470dba141447a9664b1e308a88fbf027855c645d58728c7150e1c0bd78179fef96d7350af559fbb0611ab4591e766f01c50fb50102e233fc001671acaa135f57c2e88ebe913d0caca8143ddb5cb6ad6e3c823e4eb203c99928430ea8093c0cda7e1571a8d744b9a32104d81e00c29c3cb34abec904fd14135389ad6b841e89d813ac543f57d98afda321b04b5077fbfb083a60b96f15238b30c25ddc899a776fd7bc9d32e59e87c8d6e3ddc0b60e561d89cf8b15855af8e3f121b54a4e747bc4f9d73f6d5a0aa0c11ca7ccf26585b411de40aa21048bde13c378dcc5aab8888afaef937e530a770a653db654f6451e76264aaf125ba9f2eeca3885d18c7157a9b05dfca3cf99d4ee17c1d0af536a680ae60e834816f74889ad8ccde41e33017578d6ee2863b7eb192eb993314f87be8d80afc9060df63bc30f242d5facf86231743de149207bcb9c9fe426e64300d1286a54e71ccbe6f46dddc2b64910c45225e3330ab8ad1a8d7dac6bb4ee686c0d034c3444e2e21bb3cc5b041a0162722d98e098ea0bd74337254b654ce8d07bcacc4174aba6e0589a2c3a9609a8b7c3830eada2bf37c27d839b9890d922d306d121fc121b1452bfe314253779d9e09ed58740ecbd6a5e99c4d7ff7f8d8ecfc057644dea6a29b3900d2b3131890150d847c5f57aceba8e6f19ff5b536defef58f21895ebbcdc734bb2f38d459c6dcb2b8b36cd85d552179111061bec95e305140c617283cfd7f5e39beaa7a42f401dc27d255b2bc4d537d2df5b1335ff03880cd7eb5bc9d5b411687548c16c5cf19e17fa95e7d2e66e3d83927bf758cf514e13443b3870eeac53b7561c029cb489205f9212638476f8c8ba0a3922eade2f2ca2cc7b5491ad0ab043deaf05a6bb980e8aec6bfd8cc287c0b1b893858a58cbf943f36093d502a191f8ce0dbc925444cbba8f0b5725c70f526cb413b295d9a3a5d329eab7361decd64c91abf2f0ee2979fb6c4f889ae0a8ce59e3e8e9131b5f953e83bf458a93ca20d391c0e301e50775d08ad4c5f0f6a61bebb4a47ccccb06fdcaa5743c26db00e3b257f4efbafd995397c29aff5199a882929d3a171c8b022d20095c43242e57f27c8f655dc9d142f5836db5682713378393306c2f5b7e3715d1ac3bada6a56fc77cd9f259517f94a41899d565a5c0599d255b20b8d75894c655b4d991452da0b0133fae9954614f3a129e94c35d74045bc192bcc740fe5f328b02c5616d09acc637530ad1c33c03b0a89222bea59ba0ef71c8358634566a17a5963d0e598313e5693294d27e1b411225b972d640ccd3b550a19230978a5d7db5b973762eb07bed1c5cc935bb37e83ea40daf938e7474b6a3a8ec941ed85338970ee9b785bd45197c01787fb96c4cad83b1e89ef41c145a94ab3120c3c107f5c690a3cc20046ba25239f3e18e2d4b850d6036e64c295ced2c8405acb63037c45e1ae1507a78c694ea642b38fd4dc2b72e7e12d690e96b567c38e220c4e7a52a688f5273f3512460909ab1475f316739017b35237ecc56ac352a9b3b470c6f626b33dd26288916a6f9ab48ff7e439fbc2210fec22d6d092c0a0e4bd562bda0b0603ea27f48aeb3dd2710463ad48251e0e6b6dc535f6141462a54b67ef62238871a29eef283710de585fd51e5c7453d09215ec0a5cf3248a7864dee27c16fa7f203b415692464202315c9bd335c0e93a43ad05352ed9627ede2c2fb3086d460b7d0a0497cbae63660ae24a699603d7f5ca799b4ca53cbdd725e9e99ec3e0df52b233c2dfa9b19c24c26f2d6d72500adf415783260c8e314dc3c7871b82306b5574cab26dc733614be469dc0877c8ee0548ad5d70d4bbebcf349e1d2f44a2325187cc3384de304143be5f42cc26624da7a2ffdb6cb86f36e2383b5300b9c233fb797d78fc06e3d054e2f2263736badfc16a560355bdb49d00ff1ff8c3381f0d249ba0a8b1b6cd9b3125a1c3667e65c01aae35459ed7b3ba6ac68567ad905d84a61b5638b10093c4d81cf8be96650841a7cd338b1259642d27b79656c81fae6db4eac323b9c32b6b838d8c0affeddae2ea3cdcc7fff1fb3532e1d524f9209152c28b4b657eca52ac3045fa6eede45bc530395cdb8fa1668834031a52f26f09926d9a9e415382dfd1c493b7947f7b500f18fb18b4da11bb5962192143e7eb6022c25c3927b203c93e964abfe0eb7bc1fd1ac590c74f6e3531caad2b0931cc9d58322cb8cc4748b4b1059866b98e4a487b3f8dc79bd770ee8123d985a601b9d74211611e52adb78d4dea4b9c63b933b1153fe0551691e0d36b39c38ed5cddbadf0908775049d358df853076cb6f791af52fccb27dd12fcaad578fb11edc04f9087db16cb3d2d35ad1102d1f7057cdc1ea46f1f423ad5830d8134672a440e1064f187cfda1742bc1765b76b34331fbaa430f0db29e51b9d3b8d99b45a431be804a36187d31e6cc4a0ee06497db2a70d3d3c7c900893ce272bbf934952b41bacb948ed15da4258562bb4eb1ef0e52df0f6b859ca3cc78570f542765d4f9251bc2b32aea719b0ceba0c79be99093ec95064eaae0d34bfa688adb2bfe200cc4322ed059e79742ae1ada7343908dd7a435a55884bd7119eaba6a22c0a5bc933942ead2d9aae391f44c3c9d547a4f1afb48f91e626ab0985e5cb156df53e75a4184054b7c6bc6b14e65151e56d63f28446486d82ad37544125f34208fe6b6735e45c24b23e14182357648d303047414a6deee9d589d06e2f895ccf0cc4fcc2d7692eb6497321a774895f326ead7f7d3f12e689549a2659c750682872cff07776d0c82dcad9b768559e71fe1dde905d43c2b5d3f15263571eb705319b7c10914cbbc70af1abe82c3fc1639a88e976e7355f1df090d32306eae94f6f2e56f1bbd786395c2b11bdc80dcf19c0a37042f4ea482e12245dbbee4052b619ff3f53bdbd85269c40e413744b75de009f6c4f7b85e4f98adedffadec617dc7a0c8dc8b21787e96eb61274a9bef776843215965f2561c531d25539b11c968a7b159c5ac3fd925088d9973b96b88d75d5c414d64c7d515ce0bc929eab8510853fa724f234d002e036e20d876242ac57bc6c60d6750c3968a8feefb4ea72c1e9c4dd6267d6a0780459228f43d86c0ca9015fd5e57b38659b701be02b898ca195880a203490cec0f4e9c318fcb184d51273caca76badc9ad3f2b2a8b4f4580f955f7cc7e8a40612633cddc894ef7dfcf0760f1c372e621d71bccaa464483eca624bf0b54349e4a11466eef91f3331bad2fd7dd599627924b0f2b97b1a7cfbeef8bb28c6d96fcce156ad33715e8fdb9edff2635c8e0c7217b46411de7732326ab84974fc15f2e6652bbfa121ab2ee8585fe375d583bdb3833e7d709c3f2f65b28d45240196c0ec33f3d91083a1175c5395acb3975cde4222b2e6b4db4ddba3f480e4cf7ca38e94c9693cb5e777522e1913a81a276e7fe2d9b383cf274d82085c55e59a7b1fec1720c9c2dc18c7939c17a40033b39af4fdf36d2e9384b9fd892e2fde08d8c4b65293d0269228b4af33da3583149d8957f9b7927e5decde913b464d925a86f763749463bf35d902ccc478399118ec1479de1ce4121b283a8b5b53e5d11335fab8d022558951a064f51b845be02a76d12db75616047c89016c9f250bd77e2f4d93413f19118adbb5310edc48b4f48f13379c86be32a8b2f8904c01d53066de0bd4be0679f1aa3e4335de2ef290de6218cb40cbf05fa6244b2173c6ff56debcdaf2dab00de780603e621e859adada8a7bd3d4a4f8c727cd5b63d59f23cb9f23efc4a2af27f96d84bcea2e90ec1fd8ecf80e40d61178b36fa37bc39a0d00f67f5234bd56d607d5e0fa0d56260f269bc54c9783b4ea85a019261a87873de59169abf36eeb6e42917b60150f610b06b29db5416137f5203aac879a989367630c908d0f6da9b83b127c0ae2a34a7f2c2eb716a8cd864b61c3389b4892f0b62795a6c52ad42beb6e4c658f058ab15413b37da3f1da6259753545b591751d69cfa5776beaaefdd3d43b43601fd28bd32a06ace563677c83917d5eeb9bd1f0c285edd273347845e517dc3cce0958758cba3bc5123649d3e2c878c5bf7fcaa4ea3a7dcb27169661bd051963bfd47107b8570f5d4f7842d1edb5a4922161ddac2ab52db7dc0e29505f4136ab88223bc0cb7c7b212e6256068e18d921149242ec1781a0e92807941f96682112142c07b15327c545aa3f73d846dd15645a9f712025cb736cc740a2d9b0cf5931ba0ec887222d95e1314c52463788d6f89531fdc713026e3f67c81be0d19cee61d77136fc1faa8f9b40328e2f78b81a4a3f4199514e69f1d50fa1c982b4ea65ce274213e71bacb57be377a8e773f6facdf17de5260a2efed564c2ec90b3425a6e1171b69a9274221c5ddf0a384311abe58847237756999e5fea2148bf6851292709220c222f7726c3fd288fb8d220c622556c0c67ef678bea39b29270c31108b547c6c2c1c195fb5589bf85590999b29e3b6d",
    "3a2fe6a59fdee180ab6037f55123329b77a3e60d306255fb86f1acf55d41d008553cda7dbf45de75ddf3d4d62260f80a1cc16fbdf03c101787d43a983a7ca569b2292b2a3fd22b7f2a20659e65c6285e18550ab9fa245dfe31bafed6edc7bfc9f729fb74022039ef38a05b4cd367f4d5237e410fbbb78bc7db8144b57e49c4a42c3e3b4d0b698e770b692a212e00202bc6e1b0c9f9a56c63b154e31ee90a64f2401ad6691c767b401026aa662f4ecaff1f6646f1dc606d6e96d23e7c9294c37a342734761357055360c5a4cf63e5782443ca96ce0f78fd7ed8930ee54e680b2a9e0c86e1b44110608e85f186e163f94611f1c6215705ac5c8078951dea3056d7d97aeca5c2650eb5fbab11fb1b4a54baba99c56d532b15ac7ba0983883a8962ecfa39a6797c466aba15620a1b028fdfa39df9a651c6f15a7cc2c3897941de3e9f91f733f9320491c0f65b22120bff4ea89026808ce30d2e00184f84e993d7c8b86332673105130c8d94a1d9f2b73528a8681eb4483db549b4cb6d7c16af3e01a96867c91e5562cbf118186a670cf4b68e8a0f7025197c2476c937e5d4a1369abee83af8ba9084abce65c6b6dd7e50515dc1f86a3d55040c8a05eee80e9e3fec7f39d58689ac532713ed7ff03328d0871821cdc43b6677278692924d91b17e57f9802282d5731d6f7effb1c5bdae826a602b9fb048b5967626ab5ecec46d062eeb960333d026cf571342321e17e280dd4dc386680c4c6de828c8b897a4aee18f64cccc2c62bd3cc61979cf1446a6c00e47db51e2bf5cfd8500713c2280b28a3c3b12f45264e9c87bf661413a5c2431a68c809ca8693d5bd6be4a2e2fc864d07d4697b5ba15064bb02a1368a118c276bb109008f98fb574cba25033c07afc86474a3e3ef367fa066bc167aa99350fb82d0d22afe80591742443276459c643255cfe9f4fad1526a3e972862be2cc6aa089d09accc9e17ddbcd08e350bab669669b93c2eb5d29a78530ed3a2855dc6d1b6be601bb1537ce8fdeef81693f8e9781d5ec791e89a1ad71578d8b839889035d427f111ead6cbb64e96583c5a4254650efbb944db2e9841bdd255ecc8f688608dcc48414119a3c90d1d3cb9a1f2ae58c94884e17023e2a83431a8836401719eeca008ab25ac30b75df495b92f95fb100a8c7de2d3694d1e0b99546277701c8a69acf927a2a7284cf6efa79f3e4fb32fcc0296cba26a44d8b546a8b99acf2134f6b1b14a07cf0d60205e04e066e257636558dd7a2ae327d5bc954930430d291de4e076207594cc1d7aaaf7876cbe87c9f38a39be58b958cf0abdd46f1b561a61658a58777d94fb762d8dae4e3219a1915cb530ae4e8af01ed7cafa20c039742bed0ce1580837964c21c5d3948cc8af16809bf144c27e262324b68b735c8d60285f02ced19ab2a4968620b891594558b6e5c17449f133cfa7ce11d5932fe1d9a862c3ea7aa463cde97eb8ea6900e0fb89425fbc7b8a686411931cadb8a1fa586c938a20619b947cc725d8650d30218719b6f8c11903f7397789c43f0798500cdba1cbc6debb7119721a30b47040935526386a5a9f09d020e69bbd18517c1cf3cc3d6f45f8d1b7ca1978a6b91204813df90d33cd0ef552879c407dfb0ac4b9ff3eabce8b2ee988b90c50665694665f3f2d3ccd453239b50e326011e2ed0cc45918130ce96e9c75467750370aaccc647318eafe60bb47c9e5b88536784a51370ac4b5cd8b59830fe6926e5a30f45fe9a455591d1689a4e183fc488bef51820fa46e555906dbee4456888ffd260fd19af09b5d0617e95928664b8b0b90ba72f46b38cc08bb5ad535858bd1e6dbce9f061762cf01a77d880d8a9c416e3f5daaf7cb056b8ecdafa578e82c2d790ebc4662c268c776a7f5ed2857ba7f922292ea0e2c63360aac7878e36a20c01637be2fd6ae1b6cb9c115a60a8c872fc79db4bc35835d047c324bb25fff09eb8d933acb03674d58b415661d4fd5ca8ffa7e97ce39c717e033dcd5842288f5c41aee6318b1655863b939a03ca745bd8dc8430d36160d8c28285117dde3097d4deddf07eefea10eb8d3d1119f4615969d31b9150126dfb0ecdf08220f17d5a59676604b48b34146345e5faf9b6f00fe87d018531e0f7bb3eda13972bf878910b30b710eeb14aadce3736e9e367a582bc070ad12d0d5dcce525b5a96e5d8eb979e50be123f020d0c3fe0016f4b8de1778f9f025db1b20d8b112f3a63f56fb48d94d1cb9f4ebccfc47d90f309611ef79da40c74b9a8f611e3f59250dc7adb092e5270a16e340226098011a410ff9c41964ed5cd16fc55e281c5d4c45e3227a8ed64e5077bb5090e1d0f2dfeba65c1f68712236aa72664ff3a46f6e2bbcac0c304b6c5ff869688ed5217bab84135b49d86ffd383f2bc02bd0df43dc1759f374914485742eefba2b332dd6559c3ae12a60638f3f6ba5e7082ce75cc555e7e68450359b1bd86e1fc9691bd526d6bb85c843321152d4310f0c89e001e151412812c6d302eb88adec4a175fd36afa61e09abef2780285e7fa5a403820dda83898c04fa679206cec6e51c3ad2f92e96b9004677952e594fffe5689f9c14a6c0a3cf9e5bab53902623045dce9fe280a6791d47d9a36637dca7477ab55d05aeeffc0c60ef4bc292e57d94e999dee12ba8abbba63c8030d2a7884bd33d09409ddaa4ed7c988ae090033246a0e877f7e76e1f6b220ddd1167c4c95fab080f60c6cce4730d1f79535752391be04c38bec423b55d9f4545a42c6d9346c3a1bf36791bc28caac069089f2b5d6f350426e8a1bf46e36b25ff7fddc05451bc8a457b2c63b0bb8e2ff844309dd6d7e48014528c6a87c4e79b69e87fc707dc5dd37037d29692d487205608fa94ca24db6a96b52d8abf06897b983b60b8b5a200ce2fc91097dadf013844c415f9196ece5a3398754c0e6a9343dc7372ae96114466b89f0a67350c4c86d6ef1c4716f69f72a265af57386a625cd8fe62281ff4df7c28b589b5c7267654d955362683cc810369fdc779ee8e8a1dadfb3585aa324fae17928657cfb0f1cea7898deab4f5068c0dae08dc3e9171050ccd0b563f5716c11ab71ed0dca2c13506ecc86807bcdc98b6c23bbd5298a90186f0fc820322e4ca4f5c67ba6305947911030000cb54285e4d6c2acb5c52d23fd0a74ecda4f459b9407c17728cf8c72eda643e18b52c9ce70a536d1f5f2e8a5a8f2b86cfe05e8480eb9c119da182329339787b4189b590386684555b5a45abdbafdd06a807155a033d6ae2209f6ca82ec0cf2f95aee36ea7ef88e0ceea73641d218a24bb5203b0035019ca1834a775f9b2a99aff7cc98a16281dc8e4430c342ccd4408e9c670844433f0926b251a60e9c2bd8b190a84a612fb18b3499cb823b11297122ecf57eb9c381fb2180d6cd98fd3e3b2472c82d54ddcf244ba5ee7564561e0f10416daa446a8dce20337973bda4a1352c5d6aae268a22ed3e7917dd2ceac6a1e80bb386f841485f6c7dbd2a6e5661d575521ca97e83e28ddb608d1ce7b6ee48fc0fcda0848c3a7879e8443d03aba87a7ad97d1d55aa3bc15131a124036d8b50cd9b2f9dfdad3727c3ae1a5ebfae7b7e0ac621fde579df21a7454799637d9e972af3dc7f1815d492b4c9840a6cb7d4c36640c1e14d5a2723cbe5492ae81d2f3e9d198d2d8e839d9236969286bbf4e87430771587d8c6f939c3ce481eb7c3f0897c8af31425800eef580e4956cf37e2f3eb98aeb35112e4b97505a29ff327922da9b3ca8cf830509ba598b82089f8d4848a3653e3b8b1a191a909e10f88ed6a33049b558056c12b773d618f4320f6addb980a5b076416dbbc7f9f85109e63d2b518523b438e641e8559d3a6cc2bdc923dcef487363c455e9a2726a15e95dd9a2a7c1105586a4d2602184951acd003b792f7aa3c65fea6e641f078d5f679a9a301a91da5596b651d9e71e50258ad8ff05d3bcc60c9b7fed113046af86fc1e68ca9e9d0ec6958833a00423d190636125afc87196fee6489bb8049a1b41bf3179eabe545998982f6659bd14896600bc5a9692330bbc2a1bf1983383d97fa2fc711e3e79c16928049c794c17c78d32c778974e452c2f6e9859573b3eba2d885f1ea898156b395942382a15494ceae47e261120ac5b97a5e7b0d035c229129aae4cc0e49f8d1c6f1902bc0de127960665a91d3d20fee5cf8cf6adacd93344ee94c91d3b2200c327c40d7cbe08cbd1e50d9d71c1a5a5b4cef3828e6bfb4ca07829258c6538a2619f5cbb830c345f19a228ccd564ff5eb9647e3d9dda9a368f2d9e184bf209c6032515a7391277b65c572df18d9f332f3ace793dafc467973ffa31a0da4cd8913856a841ee7cf723ef76b86e46a6525713b5344cecaad9efe2f761ea0409c22b2a5d0f6aee968710bd0ae6dd1e07d35b1d27fc62a399ba250f5243be41ebd31320a58b9c468b7fc98b74ba128e0ffb91fdb964367c9269c48b7f9bc1addcb78adc784034c49dc9777b6c5d2c7268cafbc71184e6b4569df9c046d745c79c746e2054b7ae551f20eab784a322be18b173708913fb31639d88b22cd277da2860e514f9f9e9c9a8e922f8b1225c4d0c7a65ac0270f5b08458254a3b1367ce4ecdb148f454c927a8cefacbd9fe0b480f89c0d0285e63c7c889f7e8dd572d007fcf2532b6c7c2fd5578b82a8e705882e08b5ac7e6c9b4359c74824ea554c2051b88d7ed3b898908d7a5599b617bc1da376c0be3e2f7cc5abc1a027e72c3fa8526dd1e8b89acf12946e8893d8c9f5654a932b6aab2534c8362762262b7b0db03517a12831de71482024027f95e2263d188fa8eb44b28edee4f0d6375b3c807e24e6f024f2268bbb1c2ef1517d30fb39335bea36985af4f8064fd100d2867b3c978afefce38c17646513573012f35b10d451dbac588cd9dc5ae3315fddcc597aa27cdbc8d057c52740a80bd8e7dc3c201796dae12185a151affe9af8228278a69fbacfb892184aae34eb51a11b9da67f069dce755cd0e947d1659533d444a109573d370df49f73b507cbff8d1ed71f4b98ef3528d435de8fd99ca20a824e3e3f876a729a9797f713d9e180bdab99bbcd90472f3e5ce0c802fb43a1400c12aaa17be0277a291733421ef5ee77c06851ddc9b725f30f9f1176e1268ee3b600cbbc18dbbe42213d6584fd98eb7c198f3cf73e4a43c1cb021149d70a282555625a306fd6a199d155c526e8aa42fc473165c9122b5dd0ce6bd5c7880444f66858d15db26a3542adfebb13253591b4bf7b2299c2c4104a7e3fac4955d66420d46d92be0b13f40e43e673ee1a0c1018088298bbc11386c0befaf7f4bbdc4323a3a67776f590d2cc05a2f253f8d2697154672036e5ad0ae34ad2a3cccf9f4555c9e87b55f515928725f329cd32554f1a43e00ad52d1b4bb58dc7e0b93e66e99ab1726ef9da5c94fca9ec8934ebedba989cf6392676d1d87a386a675130b7e96a6612d43b1786bc603b785367e73f9f133ab42e56c3dd43b7fcbf53d5f29b990e0dabf91a70ac3c8cac3e99e9197ae7bd111e0ff19f0363ecb0145c8fca3de55bd408ecd64dbf9d2f4e84cdc052e763e8f0753b1c0c13a186922d5fdbe88d319e7b5b41d235ea1035888b85fd2a7ec4c7dd9e1c7dc83c490501b8368ba471286ead80fb240529ae6da22bab050828598a2dea644804a8da315f35a",
    "b61f5485fca47953b6a5f4dd969577210df1e814a3db24ff178bab54a753441ed0ec97b012be7ac969fecd03b2c17bc342ae04f643748095fb31060135ae3453712f6a3f846f2d299575a8989e410dfbcfcf8c4b331911e61785860dcfa3de0c9895e1d648e40a46fcb523d32de94d55b0630b1bcc02d81d1af793d9d8b3dc5c0ed3a214966b10869a96968b6b12a8ed160ba2a94f0a48b553e95d2b00f3b73092ae52a552b8f7a4c4f790f0fd2bcd89a21bf6f7973f26ce37add70a36a9a198d3bd6dbd9aec2787d8d41e8ff3b7d864d2b54e6f2f9d1aa3df27f4ee4a36bfec19e1f244a2c6ffbd9055e7a3dd23539e835f925f3a3c34ec6dc47b9a1523f59b4319cb48bf119d0f26e98443a98a7d1c6e818e1f1a75655986a05892c05f393ffd32043976626cb3438b53cf05485f35a69aaa2546d2976f7130dad44a3227e3937d67d26bed0ba87b6c1ecc84c822282048086bd62a9b6e312625c4c4b1b37e5d9628907adb58b02f67a6927147d8777d73796a0e566b5a6e2286eee2de8187eab1a62fdd573dd9a10f944237b3832591c00bc036b98a4c2026fb94f6ed00a6456477f39cd7247afdbaab090e84115be028a6c4e458396da4757f599130ff67b9a1b65799345429264a8cfccb67a710ae63f0c99d1f4e0ed545b5bafc7f40e2534c6971d8f361fb14a5de12d4c1c884e9088603c5084a5250b92592b25c023124ee38fef5fcfe931b0dfcacbcaafb0f5b8d01fe4ee69138d4c7430a405dec1c65cc130d385d80721ef291d01f1bd9706ccfd955ef8e789c1fcfc11fe7a97655110a2ca5812a24884d8c2f89f19c6e6a5ee3ce5c297ef4aa864096fdb723e241d9ce7417c8b24812b54540fd37481c133bc6646efb32623902c3566b1bc1becf7ac4132d118e34cc47a81e77bb0293841f6915e574ba20820d7e5525b93ddf7640b8913abce242d3019e1d5b1e6cc7040212f278a06029b6bb55fe25670b7cc7c0a796567944c772ad514cf8cb424689d0a419d7f1e57cb49602af19aed01ddb7ef5ded46a985810e82d8ce03a72ad95d3eb7abf984f0f6fbe7961cf3b9a9b6928042e9cdf7fddd6730788b9b637a02a05b462710f3bfe5321210471ab6a6fc1496d1670805d858cebc569b7d2796db9661de40b1555966f8736cf72f9b20871a9b2f2a6c2d5521b28a59a71179dd0952824b5cd6f0be36c2f532af0a60bb4f05e25fbfe0ca58b0961c8490f2f81b9b597e2f8b88648df99ce32fd5893f474bf4d3527ce98e9177a5b304a032b3e3b357154da26de189ecc43208aeedc75ba9cd6f248b338df72f664572cf85487c0d360560b5f4638df0c2e76dda85467a9e5901ff83947574248967ea7caa99ec21210b0c672c045602686b58ed54e1d8506b8996a61f602a2dfe1300fe85677720fc91dd13fe1dccd4cf99d3f490b30b92de4f22b398d219d61bff117a40265609f2a98ee527bd34ae4101abe667c4616f11e9d1e7b6aadcc319f3f37a02afd59c0fbbd4d3fd2d617488708fbcfca177fcd72bc1d70fa7337232f616577869a2900cfe643b8c07fefd3a9efe8b21a7f66a856dd99cd3bc9cbd53df91084123b3981aeb85b02c837cc296d22840cd43524d28f700b5bd9d0d60438607179adde0815d19bb1f57c204f7477763cc959373a25a38828a6e6ed13bccb825e3349dfcb5b1c555e6396c0b8a3221ac814eb9f5410b967ceabc990d5d01330e95ad242ce8eb8eb95ef633489ebe0a8fca48c7223272265ac7506a73777509f981dcc5fa7ed475ecfc5ed5d031f354980ebb6339ada054c57b5e2e5ee5bc6a2856a1961177b678cbc9665decb326e47ac790a53532e14852ea6b39e53dd6108b46342c0a4517927a0a98c1bc50e334b038f2cb36520e38e153d1471eb056438c59bc414fa8c7c8ad533465732bd9c58e0729315ddccf4b61bdb8d2b22d0437803fa92ee04efa3e7cc5a2d15e142d6f6afdf5242adc649e3fd3a400240ca978ed14c63100a2a1a07c5df981b457d3a236cd6b409a3e2eed9f356152fb1efa7df481fa7a369452abb0e4bffb07990fc5bed1c8390a0b741dcceee920e52eb65e423c2df9a39260ae7254aa84b92f5a04ec179849885832d12ddb23b6db5c89e0ae50091aa8cffff9fd13431c812fe4689984244462dc99389923c280ea93654a01c0b0006ea7d63c65106bb49151cad53f165e584966e5e331711dd3058b572142da5c432abdf60814bec035e4fb916586ea1fc13f9637c6b152f7e03cfe0f25080dea8a7dd058160186da4f1380513c226466509636002ab50275366e846c35eebde816886264c655dca2225243306f224416dfa905e08b81e32525ea554362cc34d60268275cb39abdaa41702af6372d44473875a8a3e2b0f349e6d227d72c416c4a76baddc6708b50b7279a3d0fd1c07a6b86dc1963dd623ede718f4cc35d4483d93a1262023d137fc4a2106d75b0b8f5a9bd6adab1861d10d79c34533fd81269c98864f10e62694954a4c33826f14ba7f27c9b7c7983785b7429fdaa54fdc8349fa526b8a8786c165134729f64be3c1cbcf673af355d255eb3624a3a2c14263b39ba92268a568f337197a00baa0f13a5827b6e9ab34b63ea7542e8cbe848cf13e4553e8ccd4faeec3e7163687f862c91d8d27b76f60bb5b66cca496585cd13ccba5c38a481e221e02a7f0d8681deff000ad98b4bbc5ed78fc55535d87e23608649f45ba47a1653f073d7db8e222bcce66b7769fae59717b142592d789b1dd706246351005b8d33a9cdd72dd8e002687815646043205384c7c2e88318f4758694a717799f5860efcd339e745cbeb3fb7edc38b96cc0ae5f7e9fea6ce060fd726f7f38f67ea96b8ed0ddecc11be25a23eed8f385c3b33c59b1863ef04e930901f42f6cf61c51e0f3f865f9b740fb83ba7152366698e15d39e7b6c4b5996201065c8ced631a21f17ba57e9209b0615c6ad141616464e5fcf67946169d4cac38383cd84c8ba9a2cb1c990c5b32f6807bcb78841c4e780a25d2e617aa7a36d8907e0706960cc03c3ca1085be26873d803b85316c61c3bd2a26849680bb41bbfeb10fde2a714c26cb7b0a2b3b9ba6ba2169fb63ada0bc68c074affa46f16a3fdb782963cac63bc600b93f1a78d3c73d16505011fbebc82f6a2b9b86ea888199f44502edffe7039afffdc9371cf48ad462a0a334584e516000a02cccfbb5c7855036b751418a3e0e032def06e6b3b401ef2718318df68f3ea2294f9dec98668152b632dcab2b0655be0a76e87657a8678b897c8229db457409b898590ac717da7357a81851d4808d33403478d94a3bb16ea40118e676a9784c8ae5db774131ec3a49d8adda13004e67d0e08375b0c3082c77ff7af3dfecfc63605a4fa37f805b68b8565245b0d2126ee01b832c38def4ae6e81f8f99168d62ffd46d4c31ec2892631ce9d71e3a7579f0c366382f6560a524170d26728e25f024d7b0686c1108474c5689ab148ecccc66719ad99d3af30fa5f4d36577ab5f01ccfb889221bdc06a9e680b6d9211f2a47f7aea2b54c9156803ee09aa72da46b27d1a9947845c197f1947eef0596a9250578356542a1e14e1156adaa13e9f215f7aea24799b604baa7ca587548e92000cf9bd3dddeb9156d3d74f8af79b30fae36846d665b1387a5af708582eec508fe00f2c76e0bde6d32ce81bf6bd818cd8481347caf52621135f91c377cf96eea0aec364096a139ffcdd3f0897fdd46abdffac85633062391c4d043c6c53ad9d88bf37587bbe502df3ca7f1a6d70089a84c9979dde48991d44b165c279b01ae8c45384dfd08c8122a7e630a3fd4658337e35e65368f066861aaa1cb5bffafe88548e06bc926498c71e3eeaa069bfe2743c69ca4c21642424a36de60e2cf3bbfe6c358f08736fa56f480e30ccfe5bcdffc1a73692a61628f7f6806aeb86309cef4b6a4d9e859d8560f4096be1bff52b6c8aae986fbe78bc781a7ff1ebad6f52fe6b481424112a26516a37d16233a130f4edcbcce9d550ceca6cea715eab4804340cbb587355d655c579a4c70740cd062ee0c7bce2ae9177015d27eec9be378ecedbff05a2ccf69cd00d2b3db67e0717199f0fa01b3dbda246252664c261c9edcab044a221d27eb8281666e06d17fffaf054d8c7faa5fb985dc728cc166cd848a9b9bcf62a46162d5eaf5289a1130457614d1a683713e1e9738692b2c1eca67d0df831598019d539dafd2aec6d322349f22fb9fcd9594fe0ba7ac6ba92416bb401220c209d0b12c5f17b31adbadc0bd1bc0ee55c2ed0bef09d88b6cb4deac9f993f5241833c12a555320a26b3e937b4c337f6e061243f581b3df9de33433c06d2678857616de2a39aa375138be062b6d67dcfa9425f1d98d714d55ca843d54e025bba2f9927e3d9bf973de1edc6a7f9e853948c4ae9244430a0524e96dac06b388523e43f6c150c005efb8eb54731450ae1bdf3b719e09e0fe1cf1a29a9df37e1f59a26028f9f4e34ceff24540d538f0fe08ffa6589aa84f693d8b8821e8a6a5aa39d5dfce6d93f6a217b29ffe31a06a2314f1ddd629df9a574af22268fc352e1fbffda8bc71b4000c7f90b394c079dd4971e02e74ab5f67c18dad3de9a0ebf31112597cc5319c02da94cd7b8bcaea8c6c1f66e865461537b74cb31d2b5043bddeabaf32f8a0c352ba077e10f9555e9b7a2d771d1ac55d3853d5a95cb43cc2aa741abd086d16c3d1e3cf6a75ff79297265c3500984b525dd70dad562302b3efc0c1185db6ac15df28ef8d07d4c47d2a261c950fa4675603b07a60d289b2a584249ca87c1394f0dbe4a9bf5301a0a4ce2c2f5f0bb5daa7852ec6c6778d444e924ef5051d631ca1f9280d715547749e2b5059af5582e71295e9ab59c81bfb24cab541d1c60b29ab4972e7d4d2fdf9a1b8576c961dc11d23348983a35b5e2ce2ad667687f63f6b86f039a052b808c0835227c91bbfd0f3ab9b8623e4a408cb3cb92b5103fa7a8a21080367ff8dc983ded0b3745a652583468b3c455e804bc958fda1e8175457234fd03cbbb3466f796af43f030f2d62c059f9b025724a680b9efdd1d826cb0768582c4872a6c7f125a6b5ab1f3e1162f507c8f3b63d78124301dcc3703e915dc3b841f72cc1818a92200118b193a20fa3cf8513b127807dbded51d7cc399a1a211e56bc7dd00276d7d72a7ceb2d14d08f80643be98105a42e0a8df53f2f70ec74f4801779ff1f3e328f6526796d3a15ecef8994901b159e311651494f372d2a504ee7360978496896688b1f39bd21dc1e69112bf0aafc4a320512438dd9876f5c21326d7a93520f2f9e075d5a75b873615c323651c7f3eec957f0f119e64e7641dab7801c1588eceacb6635ed0d0b91ea54b6d731ffad8ebd8d9cd90e8b818acc41219dfd738388c6d904649aaeff292355320ec74b4aded1ba1acdcb3405910836e79293d1dbca4900334770f78886d4999b312093b24bf23cad345f5a98087e6757aa222b4340d79e80a46118811da0466bbc71eab9c5a1163d8d85c98e2944bdff73287bd0770fad10b4cfcc19600399d059f91ffa5215080fde59fa4de367b445cb9889949d77b29f4b98ece2f8c4f59781c2010961a35563e3ea3e92ceee7649fff5cc9ff843b3bbec054c4d47f912c2a9e81fcbf4655183c45260108cca3b8fffdc785510752e3afe048facb428d7d3e8e6e547ba4a138cacde48b82d2255f452307fa5ebc8d5b6e5c9b82ad2399533d46a8187dd1f615fd0b782da21659c7dd15caeadc4d41b4c1e45ba84877e4a5225c0536b650bb5513e4e13e2a6a1fc271563728f09ad99d37c979795a2904ff1201346ead8df369f2f354e30306b0f7ea03c8f5c86199c3bc2dff077415cab5bae21812cc8cd01506172c56789feb66745da143547d4acc79727b742fcb98b3589874d816e08e4aa01d778d7c061766be59639b9aca9e4ea41aec8bb69bd066faa45e2ef157654560eb5a8e885eb04d7b007e11ec8fbc703f078b1c29af5524de31e08ff7fe904430c29e2bcbecb210f80a4ffc689a34d697253cdcdc0638ed451c89665528181d26c3dec70e2cd14a73a7bb507bfa4c9518a11a2ca5a67353901dee79dae5c186fb172f8cb772f7d2ea1e07406bb118de84580e8d2dd6a3571954a3524b93ff15c4a4dc3ad266ce9c8972d1e6c565274aabed915a811154aea6e4b5077f723fc9a409aceee604e821760ee6631fd62087a8a811071b1f021537a0e5c9dd132ba7e506759f729fa52cc4ecfb444b875aa48e04c048461e44ed36fd757785dfdd1ec688eb0b56777cd9ebb0404426c2e6f99ae65b3945ffe5b3b93d57a7d54245725bb9de5b8da319dc8ffbea748c0a5df33294af8aac0970f3c837e9b33083088f163838cc186a4ab7cb541b6cb50505ba16923a52fccfa670f52b765752e8e77fe40c1136c0702512145f5437f12f88f56d55216c5acd9e41a184cd679296312984f493ff557205cfcebaa407e5390e78b455c60423658be0c0c36099c0de14b039efb41aaaec452eeadf2800c97393bf4c162e9b44d3711edc869c9597a90764e89060633a4fc84b61a5348a301a3fbbcd98530699698423e6f974ad9d4e64989e1209f38bc269096fa86bbfeb1185477945f13301d75b17c7b3e76b5d0106d794d53fd6e97de531e225cfc1eb6d575fbb886337c47df657406a6409f9019822d9a8cc146e04befc2d74df0da21b7f2add0e16d61ddba486c9134e618dfe0cd694997d84277a981a436d5badcf0322ce75e59d74cc9d80a97bda4f94662651ae3f995df99976a28f873ff023e515fe7330677ebd6306e8b9f16c2b35d9b4d05ae7fa4e7066d3fd8656c2b218bc0d729c649707aa2eef7d1907b1dadc3916140681d0384e344f50c1593df4697cde12b3fb13662293f3bbd327b3a927ec9167829e6936a1405bc426c2ba8034a2fc2d85c8d49d76d57b715567eb0e03a9abb7c5ef2d2e2ac6f67829bcabaa57a7a89d82ff9ade278b6d8a6e9468c72cb57b4d692d148a2c7fc2012b047d1f12c32266f2ef8f6d314d9a362c904fe1ac59ae4a23868ae0bca41e9d78b96ffcf0e0bcd14d0e0938fa7b7ec26019596c53b9c4ed79020fef783f11d37073df3c9b03019e0c9c3231f897fc10e3b266dfcab3490eb4540c0f7d9b5925b9589f8a10fcd10ad81733b316d1697eaea7da7fa2d6de8d7dfef9382eebaeef9f403577927e76d8b31986143fbcc94edcea6ea83c69edb3f854a0f04857ae6421284b81ffcc4e8005ff2ed9ea1efd7a440af2754a253589c427b6eee99ad2aaa9946f6e9b4a6c35e10d03b6561651aa274bb29a79ccebf26dcf134651331b4888dbe423519e3ea34f8be443f862cd950b7210fb0556fc968b2bddfccf33886937ae380d0b9a43992e9ac376549b4f7f785cfe897928b3dd34cae1532a325f90eaebc2427c4928beb17e9ef8f592d8cd0654317fa4454773d56deca35897750e413cd5d0c2c75357269d9d739c92fecad6f9a1ae4f71e0b4008d85d67a3470fb2c312c05537464f7c067fead48549cbac26bee3e2e4bc9506a324ad3f2c216b57392b9a9aa6fb5485da4d58235cf10af0de0b9d046260bb7bec5ee21f5b57c9a909989082a707387ef130aa7e5f862ca28d0b76cfec14becf6c9d5f033ccea3c53eeca9a34b57b6b0e7271554a6efd1aa71d50f23bae4d302e53c140e7c12003b199f648930a03499a387cad1a4270dbff9b9db4545d0d12e4fee494a8286750de292137760e630990dbfe26b91e84b538820db5c957e9975c4637dc0018b54463d7894f7ec7f6e2194c3b914650d4ec8dcceb840b1c6514c4161a4ca03aedd97c7cf6f44b1918dca91b97f6ce757133b8b84f6e0c8016d84a34da03f767892cf821c44415f14d9aa4bdbb793dd67ce3615009d650c9bf4a4a8f87d54505ff5510d6b031ba660394f53e4616095ef83381a779de49ff48e0565e1f4a04363dee8c8f947a2add676515413771ea768b93a4d2d959e3d896243986585a99be9387327de5643f7535bf2523575a5330f719cd69ac25725acaca5b6bdfaf95639753185b965b1cd46684762bff420cc907636c5ba6f8f966b6b81ab29f979",
    "c3fa0a6ac6142e2d6706b627ab16b713b2019531b035d8801ae827d7b0a5087b40c39ccbaed75c848e5e1a6b37b6e6c751cb6a83f7a8e99b176bdace7105c726befd14cc68a98686f2831125ee6fceebf7a2267f055393657606c609961a5ee9b2b21626f86b6871accc03578d6f4c6315694d80f5e9e688525ec32b9667e91297078179af3d438b3a0cbd006e902d9b78bdcdb28ebee89c340d51d4f5ccdc56e7e2d5ce9b68e5713ca272e44f962daf8f25a8a33196b50f6c33b3bc7536f949f81f67e8c4475647ac210ca6477269a8c83307e64c8132fef834f47bce6a46acd9fdbc5be6d9c40ac0e5e515a2896425c64789bde7eb69d4c2ee62b8bd5f81168a3d78017c51d67b5a2d9a16787301d7db579714ebea37ffd8478b4c12f4b8c2dcf12753d4f4e9aa4131637bb06926e8628e33b438a112e5221da65dcb6cdeddf70159c637f8bcafa3e2e83c678cdcaae577da940c2b3c5558c46f7b0b2253e2d202b683468082b139282df3d50aaffd967beef91f3183349fcf63a270872e8c74790cba66e937c62a74781c33a6e36fadf3e69605319407ea8465dc67c6f8eab98a6cfa9e37b62ff7055d320e9cc3f8c2ac90a692c4ee173e3bcc4d33fff236d12f27f75b196c92a08bc69466287c0e74433cb28515ef27ae71612d930bf9e09008296254b26cef0a939bd3fa31f2a755d407e62d99e5417bdb007f588d39966112e4038c564fbabdababc6c8500d5b7204ddc7d41b9d374d5801066f9494763d20b3abfdd8d9d825616afb45c75bc4f5aaa7bf869e3fc96124df7c9aed007b5762bb6e65c534626b046e16ef74957911b586aa79085869cad5d0a312b29840aa55837690d6af3dafc8055d02462fb313d56ffbbb492b793806a5eaf0170446a2a4f2202c9aff25a936ce95d5b13c23ced24f7942fe6bd3cf0fe77689d7f0637455d13b89fa6656c584a304cdb4557fb6433de75d93593ec8207ffaf7a6e55918e84d1cb5806fa1523dc19d570a8700805f91792762a26dd9c52e2bc553b09e923a3aef1f41a9d03d64d66860ede9be3e2cdd981b8fe1cfca43fe557a186c76cc06f3e7f5505eba50e0439d25385e80e4225d293cd08d943c021082dcfb19487327f57bc943351af21ebc6782fd89e80d6fbf9854b5b9089f30be583ac28fca361dcba26ae04b1385c738d39897c3beb548ff46e505c3cf524ea368d4ba75a4ac2795292d1ae7e0105805bd801d9f088fb02ecdf1981068d1bd488f0b2197f4bb296b30c80fdbc1b2aa96fd75add8d5bccdc4531acf26bd9fe581a097a0cd7ac2ad95b2309e8eabf9f8b8427f7155ada5ffa1a08a6391393e6c63515bd7bbe73aee2694e162eb7a019ef5962cd57d1273c3d4767e3be74b93a4c29acbb3fff824fc194a560600b419d410d54d88789c95b3f7417ec35dfe782b8f4de22a46f7b0deec2f75a74abdad2ae8f27118fe1bb67ea66936178c6981cf26b9795ad8bbac65e3b642bc6a0aa168e07963ccf511ae3fe95b1ea5271a979815f7a99481f54ced5bfbbd93b4f3a4b718e6e3271e04e99b74513b7fdf8430031d7b31cf9073e023925129395a69db602550aeba1ed21c52da8b284efb6a1883562cae32865065372d2cec91188ea3c1289db71965e6bcc7fd6cda2d67b7d9e587c580134eaeef8d8e07c78dbde8ea15822023bc96b952500b53e2522df049252e9f63bbe52f7dc7020437edfa39ea9f96e948207362a5b37a171c4377d18596b293cc988a20f39a9b007a9e29ba9931254e34632ae22f429fbfbc1621341f223a477c8b0b7c7c53ceaf070a69b79dc88e4afcb710f3cb734bf104677869b859520d8c2b87c29c99fba051aa5488924ee5fbdec25a6bad5f52a9b1424026d50252dbffa8606748ec6c2874456f1450897761e1743eba1d3fe3d16af6a2b315ad82549c270d72df8ae5f90f1b2e233cae2e12458df4845d94a71bcdc52d9b368ccfea102332af0d539ca47c888c24fcfbddc8044224bc6a9f40649629c698a8cd3c5dffc93ced5213371a634535601828ff5f3f933c3975e09d5cf7199e1e5c51ed2452cf6c5f0cc5cfd86423a1b31534d59fca815780e55edc55082001b84d866c4401d61b8f05665331b710e787b7a62b48a927bfe4815c0e1058c6aff3c5ad30b62db780459e02ea95bb9bdf8192ff44e5c7cd01bcadbc60a992f77537cf182aba6c302ebb569ddf4e2259c072f4f37d3710887627e359f7b20625d5823c187a491febb19ecf647b0ac54b80c7c7e71cd21e21eb4a1ac6738d2d2d890823bdcdf9e954e3b6fa2151f70ffd81524d77407a618d2f984b8ed05c4c4929022d07e1b91a9bfac97be146d13fbc86083c8529ef032e2f3595ec4843c9b05fbf35c7cb493970aa5f41811de7ef1ca92881cbf1b5c73ae11f1b88ff235ff1ff0aa9202edd46d02f1689bbbbd2565044fd4b9ffa3849187e2b4feb977bd56d058afed0ffefd017420e09eeef06fabedbecf6957d3a866c03c296a8b685dca8d63f5f18570ef69c856a807f76332f62a01198237ba75763078b41464e868b228de9a13980edd010e95250610fb75f549863d7bfb19ab1df50502f5fac60677fb414eb01b5573867a0190f2a52c4a275b757871d6ca5781e6cfc5fd232edb38456dced769156e0523541795d115dd18e8fcd04a2c702f5a59a31fa24e5834dfd3079ec69ac4fac51d02b1c81a9bfe007fe014dd66d799a973965196b27fd579bca90e3151e2e459feeee8369ae29d3d555160a122343720f9cd01b52d0ef0cb371b96424b4df60415f9b0b5676928de49b3184e19410946f2714605a5053d46b56ee995de28736e1ec886f20f8a8fd04d8b9b3ac7a55cd0708da166b8a885b76c8245123c42ee6e37e5f01c32630f9914c19b55a9c482fcc424ce7efbe543b9cc18cf623295cf4a784f40a2b67ac0d5b7e4230fda35d2bc42a83212079c420ca7b8dfb85806b55fcf715663c1b735e5cdc222fd29eb3e69010f12c6348d0b5ae706b5c7f7d459cc702acd32c28c1b109d2f21fa358cc27a949ef353c94c23068de27e6954394d1f7239f5a9c6d7f02024c28134240adf90a68b129c61d469c67eef3dc19769b3424969ae24eccb8e3be2538c78631dd9f0a73efdc75186af420cb532d37aba97e3a2777e063432cd59265df2748a424cdf5852d9c8201c88a803711604e047533949ba04dcd733ff9f8d1b8599999e7b305108371b0193816bba57f73513b8e3568672c1e1dc130f21d9c6cd301f5003d554e5e9da3ccf1c1e8169905decfece4191ec23cdd79a33bd9402acd0fa52149037e1426fda603e2e5b7ebd2ac0c8e43d0d7337e90376123426fafb5d0decfe58757f71a2b79a6c1f1d2991fad5d435b5c62e557b88eaa5488e38860a39b6000925862c9b3151539f4a0df81c2ff91efdb1b051911d8027266b9ec80dd69297f4703076473d75582cb8399821dd98e0c6dabfc4d85b104d0312de5cb6ea0a4c3cc98d90f514d8955181c401936b3b29c3c09f831b5ea48744eb2669eba4c6fae81e6792cf54457831cef3d467c088be141a81fa802fecd30a9516a873dafa1e307ba7257e23885568600215a0f290435f8310c25102544c12e58c2ecabf52dea2b6836765421d2629baa73a33b24d106a23993d2db6d34a4dc3bec410999ec678f959cabfe9ffd6efae0f5029cb6832fe6f04cfb46e457b35792f76a528bb987f5d8d74aa0960f348de7ba66a0e991a930c6f9d1e1dabbdc080509b1e31860a2d8bc10f49cba88dceffdcc652e9b71060213782f21cdbea771261b2696fcdd5d73507543ad1cbeb8342effef8386d02b3ff2b04af78064c7e0242bd96a093697178f8fd16ec996140a482d3d3bf47bc3e8f07d05e03810ec3b8a74f38210195bba7b37aca821617cd3553886eca2861f4fb52f9a4830a42b5b6b33e3a92ba967f216f727a210b6ccc7cb394aa1dd18309af8616cd0ff2c6dc4a96400e858e586ad758d72b62fa42ea6692b07751966d2c903fb4657648f56007a29c0fcf9f9e28164626da409d8f244bc71d2b039d95687d7ae65af16f89121610e0095496df52fc993ee2580a3a0e439472ded8c6ec98c7bb382300cefe03ebd55e02c807c90685e36a9cc9925b2bc1aac227b64ea97260729932b2a39dafd27240fc1a83c05056cf1920a95d262a9bad3a8366bf77257eaa06a1a2b6d0343aaf10d1f29fda060723cf39bd362e04df8823a408f273413c0293d558913efa8373f7598d4dd29cae7d667ca643d3b22d29c556f0c6915dc93751c4515a4e4ea2c58a2c8512df6bb8260545bd8ade56c98e46aa07dd4ad1e09abd856179bf9502585232481806ea8cafea17f03f9ac1132ae8a81b68d39a57737fe18b3a0c52fd66a6005c8ebc0667f5eeb3bd9b7fbad8f123980491e51a49978f3208371e7e227d76f434a5d0262f5e048227068811c880c021d486d7f83931b49f2ba2f246fc847967e107f8105bebbfc67270e38bf7d31ca8ddd2d0c0a25edbc0ec77da40a8f99bfbb3eac353c3009c7d0dae098e139dafd774134359d4117ab1f3a8ad4e004327ebad1cb63d594f5f4c87835e6ea24fc541e92a13f4b973f6319991c97eceb691d73d56bfdfd73f042361555f117efc0fafb93db08da52b5359bf4a2522722047b28157c524aff5abf7436c3e599431e00715885dba7508f3b8831571a27de633e37aa34eac4bd91dad07100fe6a5bedc2463a984bea8bf7bbde3e48b846273254f86ef1259111862ea00c7ac92c406e6b4709b531271efcfbccc24036c9caf11d6c1786234fb70a7c01a77a4c614390832a32b9b6432b88893dd60fba56577a31b4cb4d3903819c50f2e6d34c05d1c6b47658f5b37a72b5234fb539420a90594b0fc7e6db5f613533e625c9d8ea00c660982dbbdd8a55fe7d87ce6e0bf7f6359d8b062ddc6e48775c75cd022ded6a64fea9433dcf8ea544fdc49e2f3a6a43ac407b5856ea9dc281834d5b837f2398446198a05a0a2dd91df9fa79292d69d31a23e62e5063251bc9594f3e0fc1827ba888d96dd52b538920148a92d607f9015151e7e4ac99ff82fde8de98020f086f8a9108c0f0df13394e2746144727acb65607fe4a6d45009ea8539c34ed7d5abe421ea5f86d33a33f5d3afe99a793fefe35f9bc243947c5d1a7e81e5d63ac44e41168b6ae575041dd3873c805ebdc5934b0e8514fbc94a3aa7cbc097f28a342174bb401ea4c9ed67b8ae76091b844f737d5a1a6124a884815dd175e3fe4850a88fa37587b6b331cfe262c12d9cb185512f8757260c5d9412e4651d2315153233131ac5dca5a6701bd8b5ad315b3dfbc4dd4a2520afe79c155933eadc5ae56fba10e733267986e9d1d91318b0187fedcffd6a3a858ba397fb30329e5b5f479b3439baa70915fa89512546e4af8d2fec95de6dd89f7f2f86f6f376ee81449c60b200b53d99adc6331bddd7665c673e2ba34fdf2bb193b599e8d43d574140807f1d4b5b0bdcba3096fe6e0a75ffe2d0aacd5e85b2e60e962b56031a305b21805b334c506422f7b06426f00cf9d8a255728fecd92cd5d39746fc5f38ac6259211d649bce87d344798bd7366f27128e1581648b59bff30d1f72cb6583f93d807e52cdd0251b86d64355245dce7579391ed869703309c1de72cba4b49a734b60fdddb6ccbd0baefbdc3911a556904a2ab120753a502e4d58225537cadc6e2d1820ecf9b7ced796afae0b35ab99171c5f3319908b5d919a386ce3c53ae5c03f73b570ebfdd0652303e0dd83621a1ba9783f5ac21d9caa11eeef8f9af1057c567fa8fe08ad3aa33ec0c8873b09a0562ae3647d64e88121312c6b003ba13b49007651320701c97b71cca3cacab24a1d2ba6ac7f5bbaa0b0eea608862a3ef94ac4afc1b249f820c76bef067da5a5402d61889e980fdff7e43002e94bc321165e50dbdc77a1ddaa78b721772027c9d2c2da422f3fdb0957577983821c79e1d4e94d2e44affc4d2cb8b1923496a80399f873300fbdf1c463305c3bc2ff30cee8316465c18a8d00a3e9373c381e7821033ed567c1bf13189e450c4bc9abdc6edd4af22ec9208e78a2ee5b969f6159823a9ca06f880b4816d1c1b7e4ef7a7bfe6c92ed97cf3188346edfe510103626f768013a607"
];

function chapterSixEpilogue(playerId) {
    const value = CHAPTER_SIX_EPILOGUES[Number(playerId.slice(-3)) - 1];
    const key = [playerId, PLAYERS[playerId].password, chapterFourCode(playerId), chapterFiveCode(playerId), "epilogue"].join("|");
    const units = value.match(/.{4}/g);
    const mask = chapterSixMask(key, units.length);
    return units.map((unit, i) => String.fromCharCode(parseInt(unit, 16) ^ mask[i])).join("").split("\n\n");
}

function renderChapterSix(panel) {
    const heading = chapterTwoHeading("VI.", "Dědictví");
    const button = (label, disabled = false) => '<button id="finalNext" style="margin-top:20px"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
    const go = (phase) => document.getElementById("finalNext").addEventListener("click", () => advancePhase(phase));
    const seal = (color) => '<svg viewBox="0 0 100 100" width="90" height="90" aria-hidden="true" style="display:block;margin:24px auto"><circle cx="50" cy="50" r="46" fill="none" stroke="' + color + '"/><circle cx="50" cy="50" r="41" fill="none" stroke="' + color + '" stroke-width=".5"/>' +
        Array.from({length:12},(_,i)=>'<ellipse cx="50" cy="29" rx="5" ry="14" fill="none" stroke="' + color + '" transform="rotate(' + (i*30) + ' 50 50)"/>').join("") +
        '<circle cx="50" cy="50" r="8" fill="' + color + '"/></svg>';
    if (!game.phase || game.phase === "intro") {
        panel.innerHTML = heading +
            '<p class="chapter-text">Vyšetřování smrti Leopolda von Hartenberga bylo úspěšně ukončeno. Mezi dochovanými písemnostmi však zbývá ještě jedna listina.</p>' +
            '<p class="chapter-text">Podmínky pro její zpřístupnění stanovil sám Leopold von Hartenberg dne 21. prosince 1896. Právě jste splnili poslední z nich.</p>' +
            '<article style="background:#e9dec6;color:#493928;padding:18px;line-height:1.45;font-size:18px;text-align:left;overflow-wrap:anywhere">' +
            '<div style="text-align:right;color:#8c302b;font-size:14px">E–01</div><div style="text-align:center">SOCIETAS ARCANA<br><small>Archivní označení: T–1896/47 – Příloha</small></div>' +
            '<h3 style="text-align:center">DŮVĚRNÁ LISTINA<br>DODATEČNÉ USTANOVENÍ POSLEDNÍ VŮLE</h3>' +
            '<p>Já, Leopold von Hartenberg, ustanovuji tímto, aby s částí mého dědictví bylo naloženo způsobem níže uvedeným.</p>' +
            '<p>Předměty a písemnosti k tomuto účelu vyhrazené nechť jsou uchovány odděleně od ostatního mého majetku a nesmějí býti vydány před dnem 24. prosince léta Páně 2026.</p>' +
            '<p>Osobě níže jmenované přísluší právo převzíti jí určenou část dědictví, prokáže-li vlastním přičiněním schopnost dobrati se pravdy, již jsem po dobu svého života pokládal za hodnotu nejvyšší.</p>' +
            '<p style="text-align:center;margin-bottom:4px">Jméno oprávněného dědice:</p><p id="heirName" style="text-align:center;font-size:23px;font-style:italic;margin-top:4px"></p>' +
            '<p>Nepřísluší nikomu zkoumati důvody, pro něž jsem osobu tuto ustanovil, ani nahrazovati ji osobou jinou.</p>' +
            '<p>Nechť jest mé vůli učiněno zadost bez ohledu na dobu, jež od mého skonu uplyne.</p>' +
            '<p>Sepsáno na panství Hartenhof dne 21. prosince 1896.</p>' +
            '<p style="text-align:right"><i>Leopold von Hartenberg</i><br>Za přítomnosti svědka:<br><i>Matthias Keller</i></p></article>' +
            '<p class="chapter-text">Po důkladném přečtení listiny přejděte k převzetí dědictví.</p>' + button("Přejít k převzetí dědictví");
        document.getElementById("heirName").textContent = chapterSixName(game.playerId);
        go("envelope");
    } else if (game.phase === "envelope") {
        panel.innerHTML = heading + seal("#a65b50") +
            '<h3 style="color:var(--gold-light)">Vaše dědictví</h3>' +
            '<p class="chapter-text">Podmínky stanovené Leopoldem von Hartenbergem byly splněny.</p>' +
            '<div class="instruction">Vyhledejte ve své zásilce:<br>E–02 — Zapečetěná obálka<br><br>Nyní smíte porušit její pečeť.</div>' +
            '<p class="chapter-text">Otevřete obálku a důkladně si prohlédněte její obsah. Předměty uvnitř již neslouží k řešení žádné další šifry. Náleží Vám.</p>' +
            '<label class="confirmation"><input type="checkbox" id="envelopeConfirmed"><span>Potvrzuji otevření obálky a převzetí jejího obsahu.</span></label>' +
            button("Převzít dědictví", true);
        const check = document.getElementById("envelopeConfirmed");
        const next = document.getElementById("finalNext");
        check.addEventListener("change", () => { next.disabled = !check.checked; });
        next.addEventListener("click", () => { if (check.checked) advancePhase("epilogue"); });
    } else if (game.phase === "epilogue") {
        panel.innerHTML = heading + '<h3 style="color:var(--gold-light)">Poslední odkaz</h3>' +
            '<div id="personalEpilogue" style="text-align:left;overflow-wrap:break-word"></div>' +
            '<div style="border-top:1px solid var(--border);margin:28px 0"></div>' +
            '<p class="chapter-text" style="text-align:center">Pravda byla odhalena.<br>Dědictví bylo předáno.</p>' +
            '<p class="chapter-text">Přesto zůstává jedna otázka, na kterou žádný z dochovaných dokumentů neposkytuje odpověď.</p>' +
            '<h3 style="color:var(--gold-light);font-style:italic;font-size:24px;margin:32px 0">Jak mohl Leopold von Hartenberg znát Vaše jméno již v roce 1896?</h3>' +
            '<h3 style="color:var(--gold-light);font-style:italic">A proč si vybral právě Vás?</h3>' + button("Uzavřít archiv");
        const epilogue = document.getElementById("personalEpilogue");
        chapterSixEpilogue(game.playerId).forEach((paragraph) => {
            const element = document.createElement("p");
            element.className = "chapter-text";
            element.style.textAlign = "left";
            element.textContent = paragraph;
            epilogue.appendChild(element);
        });
        document.getElementById("finalNext").addEventListener("click", () => {
            if (!game.completed.includes(6)) game.completed.push(6);
            advancePhase("closed");
        });
    } else if (game.phase === "closed") {
        panel.innerHTML = '<div class="chapter-number">SOCIETAS ARCANA</div>' + seal("#b99b62") +
            '<h2 style="font-size:25px">Dědictví převzato</h2><p style="color:var(--gold);letter-spacing:2px">1872 — 1896 — 1926 — 2026</p>' +
            '<div style="border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:24px 0;margin:24px 0"><p>Případ uzavřen.</p><p>Poslední vůle naplněna.</p><p>Archivní fond XIII uzavřen.</p></div>' +
            '<p class="motto">Veritas numquam perit.</p><p style="color:var(--muted)">24. XII. 2026</p>';
    } else advancePhase("intro");
}

if (loadProgress()) {
    renderChapter();
} else {
    renderWelcome();
}

