document.addEventListener('DOMContentLoaded', () => {
    // Screen elements
    const mainMenu = document.getElementById('main-menu');
    const gameContainer = document.getElementById('game-container');
    const iconsScreen = document.getElementById('icons-screen');
    const settingsScreen = document.getElementById('settings-screen');
    
    // Screen switching buttons
    const playGameBtn = document.getElementById('play-game-btn');
    const changeIconsBtn = document.getElementById('change-icons-btn');
    const settingsBtn = document.getElementById('settings-btn');
    const backToMenuBtns = document.querySelectorAll('.back-to-menu-btn');
    const inGameMenuBtn = document.getElementById('menu-button');

    // Game elements
    const gameBoard = document.getElementById('game-board');
    const scoreElement = document.getElementById('score');
    const timerElement = document.getElementById('timer');
    const levelElement = document.getElementById('level');
    const resetButton = document.getElementById('reset-button');
    
    // Win Modal elements
    const winModal = document.getElementById('win-modal');
    const winModalContent = winModal.querySelector('div');
    const winMessageElement = document.getElementById('win-message');
    const finalScoreElement = document.getElementById('final-score');
    const finalTimeElement = document.getElementById('final-time');
    const playAgainButton = document.getElementById('play-again-button');
    
    // Settings elements
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const iconPackSelection = document.getElementById('icon-pack-selection');

    // --- Game State & Config ---
    const iconSets = {
        default: ['🌸', '🏯', '🎏', '🍣', '🍙', '👺', '🏮', '⛩️', '🍵', '🍜', '🗻', '🗾', '💮', '🎎', '🎋', '🍁', '🍡', '🍘'],
        cars: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🚚', '🚛', '🚜', '🛵', '🚲', '🚔', '🚍', '🚘'],
        food: ['🍎', '🍔', '🍟', '🍕', '🌭', '🍿', '🥐', '🍞', '🧀', '🥞', '🧇', '🍩', '🍪', '🎂', '🍰', '🍦', '🍧', '🍓'],
        emoji: ['😀', '😂', '😍', '😎', '😭', '😡', '🤔', '😴', '🥳', '🤯', '😱', '😇', '🤠', '🤡', '🤑', '🤫', '😈', '👻']
    };
    let currentIconSet = 'default';

    const levelConfig = { 1: { pairs: 8, grid: 'grid-cols-4', size: 'h-24 sm:h-28' }, 2: { pairs: 10, grid: 'grid-cols-5', size: 'h-20 sm:h-24' }, 3: { pairs: 12, grid: 'grid-cols-6', size: 'h-20 sm:h-24' }, 4: { pairs: 15, grid: 'grid-cols-6', size: 'h-16 sm:h-20' }, 5: { pairs: 18, grid: 'grid-cols-6', size: 'h-16 sm:h-20' } };
    const maxLevel = Object.keys(levelConfig).length;
    
    let level = 1;
    let gamesPlayed = 0;
    let cardIcons = [];
    let flippedCards = [];
    let matchedPairs = 0;
    let score = 0;
    let seconds = 0;
    let timerInterval = null;
    let gameStarted = false;
    let isChecking = false;

    // --- Screen Navigation ---
    function showScreen(screenElement) {
        mainMenu.classList.add('hidden');
        gameContainer.classList.add('hidden');
        iconsScreen.classList.add('hidden');
        settingsScreen.classList.add('hidden');
        screenElement.classList.remove('hidden');
    }

    playGameBtn.addEventListener('click', () => {
        showScreen(gameContainer);
        setupNewGame();
    });
    changeIconsBtn.addEventListener('click', () => showScreen(iconsScreen));
    settingsBtn.addEventListener('click', () => showScreen(settingsScreen));
    backToMenuBtns.forEach(btn => btn.addEventListener('click', () => showScreen(mainMenu)));
    inGameMenuBtn.addEventListener('click', () => {
        stopTimer();
        showScreen(mainMenu);
    });
    
    // --- Settings Logic ---
    themeToggleBtn.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
    });
    
    iconPackSelection.addEventListener('click', (e) => {
        const target = e.target.closest('.icon-pack-btn');
        if (!target) return;
        currentIconSet = target.dataset.iconSet;
        document.querySelectorAll('.icon-pack-btn').forEach(btn => {
            btn.classList.remove('bg-red-400', 'dark:bg-red-500', 'text-white');
            btn.classList.add('bg-slate-200', 'dark:bg-slate-700');
        });
        target.classList.add('bg-red-400', 'dark:bg-red-500', 'text-white');
        target.classList.remove('bg-slate-200', 'dark:bg-slate-700');
    });


    // --- Game Logic ---
    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    function createBoard(icons, sizeClass) {
        cardIcons = shuffle([...icons, ...icons]);
        gameBoard.innerHTML = '';
        cardIcons.forEach(icon => {
            const card = document.createElement('div');
            card.classList.add('card', 'w-full', 'cursor-pointer', 'perspective', ...sizeClass.split(' '));
            card.dataset.icon = icon;
            card.innerHTML = `<div class="card-inner"><div class="card-front"></div><div class="card-back text-4xl sm:text-5xl">${icon}</div></div>`;
            gameBoard.appendChild(card);
        });
    }
    
    function startTimer() {
        if(gameStarted) return;
        gameStarted = true;
        timerInterval = setInterval(() => {
            seconds++;
            timerElement.textContent = `${seconds}s`;
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
        gameStarted = false;
    }
    
    function setupNewGame() {
        stopTimer();
        flippedCards = [];
        matchedPairs = 0;
        score = 0;
        seconds = 0;
        isChecking = false;
        scoreElement.textContent = '0';
        timerElement.textContent = '0s';
        levelElement.textContent = level;
        winModal.classList.add('hidden');
        winModalContent.classList.add('scale-95', 'opacity-0', 'translate-y-4');

        const config = levelConfig[level];
        gameBoard.className = `grid ${config.grid} gap-2 sm:gap-4 mb-6`;
        const iconsForLevel = iconSets[currentIconSet].slice(0, config.pairs);
        createBoard(iconsForLevel, config.size);
    }
    
    function flipCard(card) {
        if (isChecking || card.classList.contains('flipped') || flippedCards.length >= 2) return;
        startTimer();
        card.classList.add('flipped');
        flippedCards.push(card);
        if (flippedCards.length === 2) checkForMatch();
    }
    
    function checkForMatch() {
        isChecking = true;
        const [card1, card2] = flippedCards;
        const icon1 = card1.dataset.icon;
        const icon2 = card2.dataset.icon;

        if (icon1 === icon2) {
            score += 10;
            scoreElement.textContent = score;
            matchedPairs++;
            flippedCards = [];
            isChecking = false;
            if (matchedPairs === levelConfig[level].pairs) endGame();
        } else {
            setTimeout(() => {
                card1.classList.remove('flipped');
                card2.classList.remove('flipped');
                flippedCards = [];
                isChecking = false;
            }, 1000);
        }
    }

    function endGame() {
        stopTimer();
        gamesPlayed++;
        finalScoreElement.textContent = score;
        finalTimeElement.textContent = `${seconds}s`;
        
        let levelIncreased = false;
        const oldLevel = level;
        if (level < maxLevel) {
            if (seconds <= 20) level = Math.min(level + 2, maxLevel);
            else if (seconds <= 30) level = Math.min(level + 1, maxLevel);
            else if (gamesPlayed > 0 && gamesPlayed % 2 === 0) level = Math.min(level + 1, maxLevel);
            levelIncreased = oldLevel < level;
        }
        
        if (levelIncreased) {
           winMessageElement.textContent = 'Level Up!';
           winMessageElement.className = 'text-3xl font-bold mb-4 text-blue-500';
        } else if (level === maxLevel && matchedPairs === levelConfig[maxLevel].pairs) {
            winMessageElement.textContent = 'Game Mastered!';
            winMessageElement.className = 'text-3xl font-bold mb-4 text-purple-500';
        } else {
           winMessageElement.textContent = 'Round Cleared!';
           winMessageElement.className = 'text-3xl font-bold mb-4 text-green-500';
        }
        
        winModal.classList.remove('hidden');
        setTimeout(() => {
            winModalContent.classList.remove('scale-95', 'opacity-0', 'translate-y-4');
        }, 10);
    }

    gameBoard.addEventListener('click', (e) => {
        const card = e.target.closest('.card');
        if (card) flipCard(card);
    });

    resetButton.addEventListener('click', setupNewGame);
    playAgainButton.addEventListener('click', setupNewGame);

    // Set default icon pack selection style
    document.querySelector(`.icon-pack-btn[data-icon-set='${currentIconSet}']`).click();
});
