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
            [1, 2, 3, 4].includes(saved.chapter)) {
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
        renderChapterThree(panel);
    }

    else if (game.chapter === 4) {
        panel.innerHTML = chapterTwoHeading("IV.", "Zmizelý archivář") +
            '<p class="chapter-text">Archivní písemnosti této kapitoly se připravují ke zpřístupnění.</p>';
    }

    appendTestingBackButton(panel);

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
    const enabled = true;
    if (!enabled || game.chapter === 1) return;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "← Zpět";
    button.style.cssText = "margin-top:24px;background:transparent;color:var(--gold-light);border:1px solid var(--border);";
    button.addEventListener("click", () => {
        const phases = ["intro", "documents", "protocol", "conclusion"];
        const index = phases.indexOf(game.phase || "intro");
        if (index > 0) {
            game.phase = phases[index - 1];
        } else {
            game.chapter -= 1;
            game.phase = game.chapter === 1 ? "intro" : "conclusion";
        }
        const lastCompleted = game.phase === "conclusion" ? game.chapter : game.chapter - 1;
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
            '<p>Podpisy původních oprávněných osob na některých písemnostech neodpovídají podpisům chovaným v našem archivu. Mám důvodné podezření, že dotčený majetek byl převeden bez vědomí a svolení jeho dosavadních držitelů. Zvláštní pozornosti zasluhuje skutečnost, že všechny listiny, v nichž jako nová oprávněná osoba vystupuje jeden a týž příjemce opakovaně, vykazují tyto nesrovnalosti. U ostatních převodů jsem podobných závad neshledal.</p>' +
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
            '<div class="instruction">Vyhledejte ve své zásilce dokumenty s označením B–01 a B–02 a důkladně je prozkoumejte.</div>' +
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
