const STORAGE_KEY = "archivum_xiii_progress";
// Disable before release: both test navigation controls.
const TESTING_ENABLED = true;
const TESTING_MODE = TESTING_ENABLED && new URLSearchParams(window.location.search).get("admin") === "1";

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
            [1, 2, 3, 4, 5, 6].includes(saved.chapter)) {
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

    appendTestingBackButton(panel);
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


// Temporary testing navigation. Set to false before release.
function appendTestingBackButton(panel) {
    const enabled = TESTING_ENABLED;
    if (!enabled || game.chapter === 1) return;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "← Zpět";
    button.style.cssText = "margin-top:24px;background:transparent;color:var(--gold-light);border:1px solid var(--border);";
    button.addEventListener("click", () => {
        const phases = game.chapter === 4
            ? ["intro", "map", "documents", "protocol", "conclusion"]
            : game.chapter === 5
                ? ["intro", "catalog", "reveal", "documents", "protocol", "testimony", "conclusion"]
                : game.chapter === 6
                    ? ["intro", "will", "envelope", "inheritance", "epilogue", "mystery", "closed"]
                    : ["intro", "documents", "protocol", "conclusion"];
        const index = phases.indexOf(game.phase || "intro");
        if (index > 0) {
            game.phase = phases[index - 1];
        } else {
            game.chapter -= 1;
            game.phase = game.chapter === 1 ? "intro" : "conclusion";
        }
        const lastCompleted = ["conclusion", "testimony", "closed"].includes(game.phase) ? game.chapter : game.chapter - 1;
        game.completed = Array.from({length: lastCompleted}, (_, i) => i + 1);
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
            '<p>Podpisy původních oprávněných osob na některých písemnostech neodpovídají podpisům chovaným v našem archivu. Mám důvodné podezření, že dotčený majetek byl převeden bez vědomí a svolení jeho dosavadních držitelů. Povšiml jsem si však jedné zvláštní okolnosti. Ve všech případech, v nichž jsem pojal podezření na padělání podpisů, připadl majetek téže osobě. U ostatních převodů jsem podobných nesrovnalostí neshledal.</p>' +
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
            '<p class="chapter-text">Co však uzavřená schrána obsahovala? A proč bylo natolik důležité, aby se její obsah nedostal do nepovolaných rukou?</p>' +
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
    return archiveDocument("D–03", "Záznam o založení archivního fondu XIII", chapterFiveFoundation()) +
        archiveDocument("D–04", "Soukromá korespondence Friedricha Adlera",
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
            '<p class="chapter-text">Jejich společné prozkoumání by mohlo objasnit, jaké tajemství Leopold von Hartenberg a Matthias Keller tak pečlivě střežili.</p>' +
            '<div class="instruction">Vyhledejte ve své zásilce:<br>D–01 — Plán panství Hartenhof<br>D–02 — Fragment archivního katalogu</div>' +
            '<label class="confirmation"><input type="checkbox" id="catalogConfirmed"><span>Dokumenty mám připraveny.</span></label><button id="catalogNext" disabled>Pokračovat</button>';
        const check = document.getElementById("catalogConfirmed");
        const next = document.getElementById("catalogNext");
        check.addEventListener("change", () => { next.disabled = !check.checked; });
        next.addEventListener("click", () => { if (check.checked) advancePhase("catalog"); });
    } else if (game.phase === "catalog") {
        panel.innerHTML = heading + '<h3 style="color:var(--gold-light)">Archivní katalog</h3>' +
            '<p class="chapter-text">Prozkoumejte plán panství Hartenhof a dochovaný fragment archivního katalogu. Získaný evidenční kód Vám umožní přístup k dalším archivním písemnostem.</p>' +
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
            '<h3 style="color:var(--gold-light)">ARCHIVNÍ FOND XIII</h3><p class="chapter-text">Třináctá komnata nebyla místností.</p>' +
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
            '<details style="text-align:left;margin-top:16px"><summary style="cursor:pointer;color:var(--gold-light);padding:10px">Znovu prohlédnout písemnosti</summary>' + chapterFiveDocuments() + '</details>';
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
    const encoded = ["2c25069dc3c7ae1053c7b9695093080907ba97e1a58f2644763b712ec71eec323b8bff89e0ac13bd2560ef94f9f9","51349f938664d1d50bd40a1e385e10d39da2799646c0f8f51b6bb6e2","9d9bf7cd90cfbc6f8ce6db17cff03d14714ff5033c0b","15c9b932f0fba97404a464d02d4e8c83d9721902d76b6123ff02a136","3eccca66d6072eadf2b6d7bcd391a9aeb17c98751b0a96c725ae24c1ddc5","fb47a4a39ece4bd364d4cdb5de5f6a42cef42454a204","58f4cf984c11319a6f92529a650c4dc60d5c525358cd","31bf3c0c0cb860ab43c3b911b48627c9154f145094323745554491e79335","9f27db404b9c7d1f8eb963412a67a376fa75364808b7a8fb","71647a1998c205c35c8ab448615ec71d0f45870a88d2d719c050d95b3cda698db77a95c9f16a","357e871706bb22125443aa5cc6e12ce2d314594ee607503b58e86835e95f6585062bb1ad","42584c04bae9b280bb8c39278fb65894616f645676331af79be4","a201a2595fd34d67bb1fcc3e37b43a87728d007937229cc9a9d20ef15220","c740b3112abac5f782d0203083fe6d9161c92e7c8cd8da10a84c7cf9"];
    const value = encoded[Number(playerId.slice(-3)) - 1];
    const key = [playerId, PLAYERS[playerId].password, chapterFourCode(playerId), chapterFiveCode(playerId)].join("|");
    const units = value.match(/.{4}/g);
    const mask = chapterSixMask(key, units.length);
    return units.map((unit, i) => String.fromCharCode(parseInt(unit, 16) ^ mask[i])).join("");
}

function renderChapterSix(panel) {
    const heading = chapterTwoHeading("VI.", "Dědictví");
    const button = (label) => '<button id="finalNext" style="margin-top:20px">' + label + '</button>';
    const go = (phase) => document.getElementById("finalNext").addEventListener("click", () => advancePhase(phase));
    const seal = (color) => '<svg viewBox="0 0 100 100" width="90" height="90" aria-hidden="true" style="display:block;margin:24px auto"><circle cx="50" cy="50" r="46" fill="none" stroke="' + color + '"/><circle cx="50" cy="50" r="41" fill="none" stroke="' + color + '" stroke-width=".5"/>' +
        Array.from({length:12},(_,i)=>'<ellipse cx="50" cy="29" rx="5" ry="14" fill="none" stroke="' + color + '" transform="rotate(' + (i*30) + ' 50 50)"/>').join("") +
        '<circle cx="50" cy="50" r="8" fill="' + color + '"/></svg>';
    if (!game.phase || game.phase === "intro") {
        panel.innerHTML = heading +
            '<p class="chapter-text">Vyšetřování smrti Leopolda von Hartenberga bylo úspěšně ukončeno.</p>' +
            '<p class="chapter-text">Všechny dostupné důkazy byly prozkoumány a skutečné okolnosti zániku společnosti Societas Arcana byly objasněny.</p>' +
            '<p class="chapter-text" style="color:var(--gold-light)">Vaše úloha však dosud není u konce.</p>' +
            '<p class="chapter-text">V původní závěti Leopolda von Hartenberga se nacházelo ustanovení odkazující na samostatnou přílohu. Tato příloha byla Matthiasem Kellerem uchovávána odděleně od ostatních písemností.</p>' +
            '<p class="chapter-text">Podmínky pro její zpřístupnění byly stanoveny samotným Leopoldem von Hartenbergem dne 21. prosince 1896.</p>' +
            '<p class="chapter-text" style="text-align:center;font-style:italic">Právě jste splnili poslední z nich.</p>' + button("Zpřístupnit poslední listinu");
        go("will");
    } else if (game.phase === "will") {
        panel.innerHTML = heading +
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
            '<p style="text-align:right"><i>Leopold von Hartenberg</i><br>Za přítomnosti svědka:<br><i>Matthias Keller</i></p></article>' + button("Pokračovat");
        document.getElementById("heirName").textContent = chapterSixName(game.playerId);
        go("envelope");
    } else if (game.phase === "envelope") {
        panel.innerHTML = heading + seal("#a65b50") +
            '<h3 style="color:var(--gold-light)">Oprávněný dědic</h3>' +
            '<p class="chapter-text">Podmínky stanovené Leopoldem von Hartenbergem byly splněny.</p>' +
            '<p class="chapter-text">Písemnosti a předmět, které Vám byly vyhrazeny, mohou být nyní vydány.</p>' +
            '<div class="instruction">Vyhledejte ve své zásilce:<br>E–02 — Zapečetěná obálka<br><br>Nyní smíte porušit její pečeť.</div>' +
            '<p class="chapter-text" style="text-align:center;font-style:italic">Po sto třiceti letech.</p>' + button("Obálka otevřena");
        go("inheritance");
    } else if (game.phase === "inheritance") {
        panel.innerHTML = heading + '<h3 style="color:var(--gold-light)">Vaše dědictví</h3>' +
            '<div class="instruction">E–03 — Dědická listina</div><p class="chapter-text">Doklad o naplnění poslední vůle Leopolda von Hartenberga.</p>' +
            '<div class="instruction">E–04 — Pamětní medailon</div><p class="chapter-text">Znak společnosti Societas Arcana a připomínka pravdy, která nebyla zapomenuta.</p>' +
            '<p class="chapter-text">Tyto předměty již neslouží k rozluštění žádné další šifry. Náleží Vám.</p>' + button("Převzít dědictví");
        go("epilogue");
    } else if (game.phase === "epilogue") {
        panel.innerHTML = heading + '<h3 style="color:var(--gold-light)">Poslední odkaz</h3>' +
            '<p class="chapter-text" style="font-style:italic">Ne každé dědictví lze vyjádřiti hodnotou majetku.</p>' +
            '<p class="chapter-text">Některá spočívají v důvěře, již jeden člověk vložil v druhého. Jiná v odvaze hledati pravdu i tam, kde ji ostatní přestali hledati.</p>' +
            '<p class="chapter-text">Leopold von Hartenberg Vám nezanechal pouze předměty. Zanechal Vám také připomínku hodnot, jejichž význam nepomíjí ani s časem.</p>' + button("Pokračovat");
        go("mystery");
    } else if (game.phase === "mystery") {
        panel.innerHTML = heading +
            '<p class="chapter-text" style="text-align:center">Pravda byla odhalena.<br>Dědictví bylo předáno.</p>' +
            '<p class="chapter-text">Přesto zůstává jedna otázka, na kterou žádný z dochovaných dokumentů neposkytuje odpověď.</p>' +
            '<h3 style="color:var(--gold-light);font-style:italic;font-size:24px;margin:32px 0">Jak mohl Leopold von Hartenberg znát Vaše jméno již v roce 1896?</h3>' +
            '<h3 style="color:var(--gold-light);font-style:italic">A proč si vybral právě Vás?</h3>' + button("Uzavřít archiv");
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
