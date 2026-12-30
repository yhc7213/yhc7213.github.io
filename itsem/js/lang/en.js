// js/lang/en.js — English language pack for Itsem (잇셈).
// Adding another language (e.g. js/lang/ja.js) follows the exact same export shape.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const EXACT = {
  // Brand & app metadata
  '잇셈 — 숫자 잇기 퍼즐': 'Itsem — Number Chain Puzzle',
  '잇셈': 'ITSEM',
  '숫자를 이어 합을 맞추는 퍼즐': 'Link numbers to match the target sum',
  '숫자를 이어 목표 합을 맞추는 미니멀 퍼즐': 'Minimal number-chain puzzle: link adjacent tiles to match the target sum.',

  // Home screen & navigation
  '뽑기': 'Draw',
  '오늘의 뽑기': 'Daily Draw',
  '상점': 'Shop',
  '상점 열기': 'Open Shop',
  '설정': 'Settings',
  '오늘의 퍼즐': 'Daily Puzzle',
  '모두 같은 판': 'Same board for all',
  '끝없이': 'Endless',
  '점수를 겨루는 판': 'Chase a high score',
  '하던 판 이어하기': 'Resume game',
  '최고': 'Best',
  '순위': 'Rankings',
  '스테이지': 'Stages',
  '스테이지 목록': 'Stages',
  '게임 방법': 'How to Play',

  // Ranks
  '실마리': 'Thread',
  '매듭': 'Knot',
  '다리': 'Bridge',
  '별자리': 'Starlight',
  '은하': 'Galaxy',
  '우주': 'Cosmos',
  '가장 높은 등급이에요': 'Highest rank reached',

  // Top bar & HUD
  '일시정지': 'Paused',
  '힌트': 'Hint',
  '아이템': 'Items',
  '점수': 'Score',
  '연속 ×1.5': 'Streak ×1.5',
  '목표': 'Target',
  '다음 목표와 바꾸기': 'Swap with next target',
  '다음': 'Next',
  '남은 턴': 'Turns',
  '깰 타일을 누르세요 ·': 'Tap a tile to break ·',
  '취소': 'Cancel',

  // Praise & Knot callouts
  '좋아요!': 'Nice!',
  '멋져요!': 'Great!',
  '대단해요!': 'Amazing!',
  '완벽해요!': 'Brilliant!',
  '매듭!': 'Knot!',
  '매듭! ×1.5 · 턴 +1': 'Knot! ×1.5 · +1 Turn',

  // Missions (short labels & states)
  '5칸 이상': '5+ Chain',
  '6칸 이상': '6+ Chain',
  '7칸 이상': '7+ Chain',
  '타일': 'Tiles',
  '숫자 6': 'Sixes',
  '돌 깨기': 'Stones',
  '별 쓰기': 'Stars',
  '연달아': 'Streak',
  '완료': 'Done',

  // Coaching & replay bar
  '숫자를 이어 합이 <b>목표</b>와 같아지면 손을 떼세요': 'Link tiles to reach the <b>Target</b>, then release',
  '<b>5칸 이상</b> 이으면 턴을 돌려받아요': 'Chain <b>5+ tiles</b> to earn bonus turns',
  '<b>4칸 이상</b>을 연달아 이으면 점수가 배로 늘어요': 'Keep linking <b>4+ tiles</b> per turn to boost your score',
  '풀이 다시 보기 · <b>화면을 누르면 멈춰요</b>': 'Replay · <b>Tap the board to stop</b>',

  // Menu & Settings
  '계속하기': 'Resume',
  '다시 시작': 'Restart',
  '정말 다시 시작': 'Tap again to restart',
  '홈으로': 'Home',
  '이름': 'Name',
  '도전장과 순위에 보일 이름': 'Name for rivals & ranks',
  '소리': 'Sound',
  '진동': 'Haptics',
  '화면 흔들림': 'Screen Shake',
  '화면 색': 'Appearance',
  '자동': 'Auto',
  '밝게': 'Light',
  '어둡게': 'Dark',
  '언어': 'Language',
  '개인정보 처리 안내': 'Privacy Policy',
  '닫기': 'Close',

  // Result sheet
  '클래식': 'Classic',
  '게임 끝': 'Game Over',
  '목표 달성!': 'Stage Clear!',
  '턴이 모자랐어요': 'Out of Turns',
  '이겼어요!': 'You Won!',
  '비겼어요': 'It’s a Tie',
  '아쉽게 졌어요': 'So Close',
  '점수가 똑같아요': 'Exact same score',
  '최고 기록': 'New Best',
  '최고 점수 0': 'Best Score 0',
  '등급 상승': 'Rank Up',
  '지운 횟수': 'Clears',
  '가장 긴 연결': 'Best Chain',
  '최고 연속': 'Best Streak',
  '미션': 'Missions',
  '광고 보고 2배': 'Watch Ad ×2',
  '다음 스테이지': 'Next Stage',
  '다시 도전': 'Try Again',
  '다시 하기': 'Play Again',
  '결과 공유': 'Share Result',
  '도전장 보내기': 'Send Challenge',
  '풀이 다시 보기': 'Watch Replay',

  // Continue sheet
  '지금': 'Score',
  '점': '',
  '턴이 다 떨어졌어요': 'Out of Turns',
  '5턴을 받아 이 판을 이어갈 수 있어요. 한 판에 한 번만 됩니다.': 'Get 5 extra turns to continue this board. Once per game.',
  '· 이어하기': '· Continue',
  '광고 보고 이어하기': 'Watch Ad to Continue',
  '그만하기': 'End Game',

  // Items & Shop
  '망치': 'Hammer',
  '타일 하나를 골라 깨요': 'Break any tile you tap',
  '섞기': 'Shuffle',
  '판 전체를 다시 섞어요': 'Reshuffle the whole board',
  '턴 +3': '+3 Turns',
  '남은 턴을 3 늘려요': 'Add 3 extra turns',
  '바꾸기 +1': '+1 Swap',
  '목표 바꾸기를 1번 채워요': 'Refill 1 target swap',
  '가장 길게 이을 길을 보여 줘요': 'Show the longest chain',
  '아이템마다 한 판에 3번까지 쓸 수 있어요. 가진 게 없으면 구슬로 바로 사서 씁니다.': 'Use each item up to 3 times per game. If you run out, Beads buy one on the spot.',
  '이 판에서 다 썼어요': 'Limit reached',
  '턴이 가득 찼어요': 'Turns full',
  '바꾸기가 가득 찼어요': 'Swaps full',
  '광고 보고 구슬 50개 받기': 'Watch Ad for 50 Beads',
  '오늘 광고 보상을 다 받았어요': 'All daily ad rewards claimed',
  '구슬 채우기': 'Get Beads',
  '타일 색': 'Tile Themes',
  '잇는 선 색': 'Line Colors',
  '구슬은 판을 끝낼 때마다 점수 200점에 1개, 미션 하나에 3개씩 받습니다. 출석, 오늘의 뽑기, 등급 상승, 오늘의 퍼즐 첫 도전, 도전장 승리로도 받습니다.': 'Earn 1 Bead per 200 points and 3 per mission. You also earn Beads from daily login, Daily Draw, Rank Ups, Daily Puzzle, and Challenge wins.',

  // Tile themes
  '기본': 'Classic',
  '숲': 'Forest',
  '모래': 'Sand',
  '벚꽃': 'Blossom',
  '밤바다': 'Deep Sea',
  '호박': 'Amber',
  '노을': 'Dusk',

  // Line colors
  '먹색': 'Ink',
  '하늘': 'Sky',
  '포도': 'Grape',
  '민트': 'Mint',
  '금빛': 'Gold',
  '산호': 'Coral',

  // Shop states
  '지금 쓰는 색이에요': 'Currently equipped',
  '지금 쓰는 선이에요': 'Currently equipped',
  '가지고 있어요': 'Owned',
  '숫자 타일 색이 바뀌어요': 'Changes tile colors',
  '숫자를 잇는 선 색이 바뀌어요': 'Changes link line color',
  '쓰는 중': 'Active',
  '쓰기': 'Use',
  '한 번 더 눌러 사기': 'Tap again to buy',

  // Paid products
  '광고 없애기': 'Remove Ads',
  '판 사이 광고가 나오지 않아요 · 구슬 300개도 드려요': 'No ads between games · Includes 300 Beads',
  '구슬 한 줌': 'Handful of Beads',
  '구슬 500개': '500 Beads',
  '구슬 한 주머니': 'Pouch of Beads',
  '구슬 1,800개 · 한 줌보다 20% 더': '1,800 Beads · 20% bonus value',
  '구슬 한 상자': 'Chest of Beads',
  '구슬 5,000개 · 한 줌보다 43% 더': '5,000 Beads · 43% bonus value',

  // Attendance & Daily Draw
  '출석 보상': 'Daily Login',
  '하루도 빠지지 않으면 보상이 점점 커져요': 'Log in daily for bigger rewards',
  '하루도 빠지지 않으면 보상이 점점 커져요.': 'Log in daily for bigger rewards.',
  '받기': 'Claim',
  '광고 보고 구슬 2배로 받기': 'Watch Ad for 2× Beads',
  '타일 하나를 골라 뒤집으세요.': 'Pick a tile to flip.',
  '오늘 뽑기는 다 했어요. 내일 다시 엎어 둘게요.': 'All done for today. Come back tomorrow!',
  '첫째 타일': 'First tile',
  '둘째 타일': 'Second tile',
  '셋째 타일': 'Third tile',
  '광고 보고 한 번 더': 'Watch Ad to Draw Again',

  // Challenges & Rankings
  '친구': 'Friend',
  '도전장이 왔어요': 'Challenge Received',
  '같은 판에서 시작해 이 점수를 넘으면 이깁니다. 아이템 없이 겨뤄요.': 'Start on the exact same board and beat this score to win. No items allowed.',
  '도전 받기': 'Accept Challenge',
  '나중에': 'Later',
  '순위 종류': 'Ranking category',
  '순위에 보일 이름': 'Ranking Name',
  '비워 두면 익명': 'Blank = Anonymous',
  '순위에는 이 이름과 기록만 올라갑니다. 기록은 둔 수를 서버에서 다시 두어 확인합니다.': 'Only this name and your record are uploaded. Moves are verified by replaying them on the server.',
  '아이템 없이 끝낸 판의 최고 점수예요': 'Highest scores achieved without items',
  '스테이지에서 모은 별이 많은 순서예요': 'Ranked by total stars earned in Stages',
  '오늘의 퍼즐을 끝내면 순위에 올라요': 'Finish today’s Daily Puzzle to join the rankings',
  '끝없이를 아이템 없이 끝내면 순위에 올라요': 'Finish Endless without items to join the rankings',
  '스테이지를 깨면 순위에 올라요': 'Clear a Stage to join the rankings',
  '오늘': 'Daily',
  '익명': 'Anonymous',
  '나': 'You',
  '순위를 불러오지 못했어요.\n연결을 확인하고 다시 눌러 주세요.': 'Could not load rankings.\nCheck your connection and try again.',
  '아직 기록이 없어요.\n첫 기록을 남겨 보세요.': 'No scores yet.\nBe the first on the board!',

  // Toasts & Feedback
  '끝까지 봐야 보상을 받아요': 'Watch the full ad to claim your reward',
  '지금은 볼 수 있는 광고가 없어요': 'No ads available right now',
  '별 타일이에요 · 정말 깰까요? 한 번 더 누르세요': 'Star tile! Tap again to break it',
  '오늘의 퍼즐과 도전은 힌트 없이 겨뤄요': 'No hints in Daily Puzzle or Challenges',
  '오늘의 퍼즐과 도전은 아이템 없이 겨뤄요': 'No items in Daily Puzzle or Challenges',
  '이을 길이 없어서 판을 섞었어요': 'No moves left — board shuffled',
  '바꾸기를 다 썼어요 · 가방에서 채울 수 있어요': 'Out of Swaps · Refill in your bag',
  '바꾸기를 다 썼어요 · 레벨이 오르면 채워져요': 'Out of Swaps · Refills on level up',
  '도전장 링크를 복사했어요': 'Challenge link copied',
  '결과를 복사했어요': 'Result copied',
  '이 기기에서는 공유할 수 없어요': 'Sharing is not supported on this device',
  '내일 다시 받을 수 있어요': 'Come back tomorrow',

  // How to Play
  '단계마다 목표가 있습니다. 주어진 턴 안에 목표를 채우면 다음 단계가 열리고, 턴을 많이 남길수록 별을 더 받습니다. 단계가 오를수록 목표가 커집니다.': 'Each stage has its own goal. Clear it within the turn limit to unlock the next stage — more turns left means more stars. Goals grow tougher as you advance.',
  '잇기': 'Linking',
  '이웃한 숫자를 손가락으로 끌어 이으세요. 가로, 세로, 대각선 모두 됩니다.': 'Drag across adjacent number tiles — horizontally, vertically, or diagonally.',
  '맞추기': 'Matching',
  '합이 목표와 같아지면 선이 주황색으로 바뀝니다. 그때 손을 떼면 지워집니다.': 'When the sum matches the target, the line turns coral. Release to clear the tiles.',
  '턴': 'Turns',
  '한 번 지울 때마다 1턴이 줄어듭니다. 0이 되면 끝납니다.': 'Each clear uses 1 turn. The game ends when turns reach 0.',
  '길게 잇기': 'Long Chains',
  '5칸은 +1턴, 6칸은 +2턴, 7칸 이상은 +3턴을 돌려받습니다. 점수도 길수록 훨씬 커집니다.': 'Link 5 tiles for +1 Turn, 6 for +2 Turns, and 7+ for +3 Turns. Longer chains also score much higher.',
  '매듭 (닫힌 고리)': 'Knot (Closed Loop)',
  '4칸 이상으로 목표 합을 맞춘 뒤': 'Match the target sum with 4+ tiles, then',
  '시작 타일로 돌아와 고리를 닫으면': 'return to the start tile to close the loop',
  '매듭이 됩니다. 점수가 ×1.5배가 되고 턴을 +1 더 돌려받으며, 고리 안쪽 돌이 한꺼번에 깨지고 큰 숫자가 작게 다듬어집니다.': 'to tie a Knot. Score 1.5× points and get an extra turn. Stones inside the loop break, and large numbers get smaller.',
  '연속': 'Streak',
  '4칸 이상을 연달아 이으면 점수 배수가 ×1.5, ×2로 올라 최대 ×3까지 갑니다. 3칸 이하로 지우면 처음으로 돌아갑니다.': 'Clear 4+ tiles on consecutive turns to raise your multiplier (×1.5, ×2, up to ×3). Clearing 3 or fewer tiles resets it.',
  '끝없이와 오늘의 퍼즐에서는 판 아래에 미션이 항상 3개 있습니다. 하나를 깨면 턴을 받고 새 미션이 채워집니다.': 'In Endless and Daily Puzzle, 3 missions are always active below the board. Complete one to earn turns and get a new mission.',
  '바꾸기': 'Swap',
  '목표 아래 버튼을 누르면 지금 목표와 다음 목표를 맞바꿉니다. 2번으로 시작하고, 끝없이와 오늘의 퍼즐에서는 레벨이 오를 때마다 1번씩 채워집니다.': 'Tap the button below the target to swap it with the next one. You start with 2 charges, plus 1 on every level up in Endless and Daily Puzzle.',
  '별과 돌': 'Stars & Stones',
  '6칸 이상 이으면 별 타일이 생깁니다. 0으로 세고 함께 지우면 점수가 2배입니다. 돌 타일은 이을 수 없고, 바로 옆 타일을 지우면 깨집니다.': 'Chain 6+ tiles to spawn a Star tile — it counts as 0 and doubles your chain’s score. Stone tiles can’t be linked; clear an adjacent tile to break them.',
  '막힌 판': 'No Moves',
  '지금 목표를 만들 길이 하나도 없으면 판이 저절로 섞입니다. 턴은 줄지 않습니다. 길이 한두 개뿐일 때는 잠시 기다리면 그중 하나를 알려 줍니다.': 'If no chain can reach the target, the board shuffles automatically at no turn cost. When only 1–2 moves exist, a subtle hint appears after a brief wait.',
  '화면 오른쪽 위 전구를 누르면 지금 가장 길게 이을 수 있는 길을 보여 줍니다. 힌트가 없으면 구슬 15개로 바로 봅니다. 스테이지와 끝없이에서 씁니다.': 'Tap the bulb at the top right to reveal the longest chain available. If you have none left, 15 Beads reveal it instantly. Available in Stages and Endless.',
  '구슬과 아이템': 'Beads & Items',
  '판을 끝내면 구슬을 받습니다. 구슬로 힌트, 섞기, 망치, 턴 +3, 바꾸기 +1 아이템과 타일 색, 잇는 선 색을 살 수 있습니다. 아이템은 스테이지와 끝없이에서 쓰고, 화면 오른쪽 위 가방에 있습니다.': 'Earn Beads after every game to buy Hint, Shuffle, Hammer, +3 Turns, +1 Swap, Tile Themes, and Line Colors. Use items from the top-right bag in Stages and Endless.',
  '홈 화면의 뽑기에서 하루에 한 번, 엎어 둔 타일 셋 가운데 하나를 뒤집어 구슬이나 아이템을 받습니다.': 'Once a day on the home screen, flip one of three face-down tiles to win Beads or an item.',
  '도전장': 'Challenges',
  '아이템 없이 끝낸 판은 결과 화면에서 도전장으로 보낼 수 있습니다. 받은 사람은 같은 판에서 시작해 점수를 겨룹니다.': 'Send any item-free game as a challenge link from the results screen. Your friend starts on the exact same board to beat your score.',
  '오늘의 퍼즐 점수, 아이템 없이 끝낸 끝없이 최고 점수, 스테이지에서 모은 별로 다른 사람들과 순위를 겨룹니다. 홈 화면의 순위에서 봅니다.': 'Compete globally in Daily Puzzle scores, item-free Endless high scores, and total Stage stars from the Rankings menu.',
  '알겠어요': 'Got it',

  // Test ad / purchase stand-in
  '시험용 화면': 'Test overlay',
  '시험용': 'TEST',
  '광고가 나올 자리': 'Ad Placeholder',
  '아직 광고가 연결되지 않았어요. 실제 광고가 아닙니다.': 'No ad network is connected yet. This is not a real ad.',
  '확인': 'OK',
  '건너뛰기': 'Skip',
  '보상을 받았어요': 'Reward earned',
  '보상을 주는 광고가 여기에 나옵니다. 지금은 시험용 화면이고 실제 광고가 아닙니다.': 'A rewarded ad will play here. This is a test preview, not a real ad.',
  '판 사이 광고가 나올 자리': 'Interstitial Ad Placeholder',
  '판을 몇 번 끝내면 다음 판으로 넘어가기 전에 광고가 한 번 나옵니다. 지금은 시험용 화면입니다.': 'A short ad appears between games every few rounds. This is a test preview.',
  '이제 닫을 수 있어요': 'You can close this now',
  '결제 화면이 나올 자리': 'Purchase Placeholder',
  '실제 결제가 아닙니다. 돈이 나가지 않아요. 산 것으로 치고 흐름만 확인합니다.': 'This is a test preview. No money is charged — simulate a purchase to test the flow.',
  '산 것으로 하기': 'Simulate Purchase',
};

const trName = (name) => (name === '친구' ? 'Friend' : name);
const trTerm = (s) => EXACT[s] || s;
const plural = (n, one, many) => (String(n) === '1' ? one : many);

const PATTERNS = [
  // Ranks
  [/^(실마리|매듭|다리|별자리|은하|우주)까지 ([\d,]+)점$/, (_, r, n) => `${n} to ${trTerm(r)}`],

  // Mission / stage goal descriptions
  [/^(\d+)칸 이상 잇기 (\d+)번$/, (_, len, g) => `Link ${len}+ tiles ×${g}`],
  [/^타일 ([\d,]+)개 지우기$/, (_, g) => `Clear ${g} tiles`],
  [/^숫자 6을 ([\d,]+)개 지우기$/, (_, g) => `Clear ${g} sixes`],
  [/^돌 ([\d,]+)개 깨기$/, (_, g) => `Break ${g} ${plural(g, 'stone', 'stones')}`],
  [/^별 타일 ([\d,]+)개 쓰기$/, (_, g) => `Use ${g} star ${plural(g, 'tile', 'tiles')}`],
  [/^4칸 이상을 ([\d,]+)번 연달아 잇기$/, (_, g) => `4+ chain streak ×${g}`],
  [/^([\d,]+)점 얻기$/, (_, g) => `Score ${g} pts`],

  // Compound mission toasts & aria labels
  [/^목표 · (.+)$/, (_, body, sub) => `Goal · ${sub(body)}`],
  [/^(.+) · 보상 \+(\d+)턴$/, (_, body, n, sub) => `${sub(body)} · +${n} ${plural(n, 'Turn', 'Turns')}`],
  [/^목표, (.+)$/, (_, body, sub) => `Goal, ${sub(body)}`],
  [/^(.+), 보상 (\d+)턴$/, (_, body, n, sub) => `${sub(body)}, reward +${n} ${plural(n, 'turn', 'turns')}`],

  // Home & dates
  [/^스테이지 (\d+) 이어하기$/, (_, n) => `Continue Stage ${n}`],
  [/^스테이지 (\d+)$/, (_, n) => `Stage ${n}`],
  [/^스테이지 목록 · 별 ([\d,]+)개$/, (_, n) => `Stages · ${n} ★`],
  [/^최고 ([\d,]+)점$/, (_, n) => `Best ${n}`],
  [/^오늘 ([\d,]+)점$/, (_, n) => `Today ${n}`],
  [/^(\d{1,2})월 (\d{1,2})일 · 모두 같은 판$/, (_, m, d) => `${MONTHS[Number(m) - 1] || m} ${d} · Same board`],
  [/^(\d{1,2})월 (\d{1,2})일 · 모두 같은 판에서 겨뤄요$/, (_, m, d) => `${MONTHS[Number(m) - 1] || m} ${d} · Everyone plays the same board`],

  // Top bar & HUD
  [/^도전 · (.+) ([\d,]+)점$/, (_, name, s) => `Challenge · ${trName(name)} ${s}`],
  [/^오늘의 퍼즐 · 레벨 (\d+)$/, (_, lv) => `Daily Puzzle · Lv.${lv}`],
  [/^끝없이 · 레벨 (\d+)$/, (_, lv) => `Endless · Lv.${lv}`],
  [/^연속 (\d+) · ×([\d.]+)$/, (_, n, m) => `Streak ${n} · ×${m}`],
  [/^연속 (\d+)$/, (_, n) => `Streak ${n}`],

  // Canvas chip, floaters, banners & play toasts
  [/^(\d+) · 매듭!(.*)$/, (_, sum, mark) => `${sum} · Knot!${mark}`],
  [/^(\d+) · (\d+)칸(.*)$/, (_, sum, len, mark) => `${sum} · ${len} ${plural(len, 'tile', 'tiles')}${mark}`],
  [/^매듭 \+([\d,]+)$/, (_, g) => `Knot +${g}`],
  [/^(\d+)칸 고리 · ×([\d.]+)$/, (_, len, m) => `${len}-tile loop · ×${m}`],
  [/^다듬기 (\d+)칸$/, (_, n) => `Trimmed ${n}`],
  [/^\+(\d+)턴$/, (_, n) => `+${n} ${plural(n, 'Turn', 'Turns')}`],
  [/^레벨 (\d+) · 턴 \+(\d+) · 바꾸기 \+1$/, (_, lv, b) => `Level ${lv} · +${b} ${plural(b, 'Turn', 'Turns')} · +1 Swap`],
  [/^(.+)의 점수를 넘었어요!$/, (_, name) => `You beat ${trName(name)}’s score!`],

  // Items & hints
  [/^쓰기 · ([\d,]+)개$/, (_, n) => `Use · ${n}`],
  [/^구슬 ([\d,]+)개로 (.+) 아이템을 샀어요$/, (_, p, item) => `Bought ${trTerm(item)} for ${p} Beads`],
  [/^구슬이 ([\d,]+)개 모자라요$/, (_, n) => `Need ${n} more Beads`],
  [/^(\d+)칸짜리 길이 보이고 있어요$/, (_, len) => `Showing a ${len}-tile chain`],
  [/^구슬 ([\d,]+)개로 힌트를 봤어요 · (\d+)칸$/, (_, p, len) => `Used ${p} Beads for a hint · ${len} tiles`],
  [/^광고로 힌트를 봤어요 · (\d+)칸$/, (_, len) => `Ad hint shown · ${len} tiles`],
  [/^가장 긴 길은 (\d+)칸이에요$/, (_, len) => `Longest chain: ${len} tiles`],
  [/^([\d,]+)개 있어요$/, (_, n) => `Owned: ${n}`],

  // Game over & stage clear rewards
  [/^점수 ([\d,]+)$/, (_, n) => `Score ${n}`],
  [/^미션 ([\d,]+)$/, (_, n) => `Missions ${n}`],
  [/^첫 완료 ([\d,]+)$/, (_, n) => `First clear ${n}`],
  [/^(\d+)단계 돌파 ([\d,]+)$/, (_, s, n) => `Stage ${s} milestone ${n}`],
  [/^별 (\d+)개 ([\d,]+)$/, (_, k, n) => `${k} ${plural(k, 'Star', 'Stars')} ${n}`],
  [/^다시 완료 ([\d,]+)$/, (_, n) => `Clear again ${n}`],
  [/^턴 (\d+)개를 남겼어요$/, (_, n) => `${n} ${plural(n, 'turn', 'turns')} left`],
  [/^도전 보너스 ([\d,]+)$/, (_, n) => `Effort bonus ${n}`],
  [/^오늘의 퍼즐 · ([\d-]+)$/, (_, d) => `Daily Puzzle · ${d}`],
  [/^오늘 최고 ([\d,]+)점$/, (_, n) => `Today’s Best ${n}`],
  [/^첫 도전 ([\d,]+)$/, (_, n) => `First play ${n}`],
  [/^승리 ([\d,]+)$/, (_, n) => `Victory ${n}`],
  [/^([\d,]+)점 차이로 이겼어요$/, (_, d) => `Won by ${d} pts`],
  [/^([\d,]+)점이 모자랐어요$/, (_, d) => `Short by ${d} pts`],
  [/^등급 상승 ([\d,]+)$/, (_, n) => `Rank up ${n}`],
  [/^최고 점수 ([\d,]+)점$/, (_, n) => `Best Score ${n}`],

  // Shop & IAP
  [/^(.+) 타일 색으로 바꿨어요$/, (_, name) => `Equipped ${trTerm(name)} tile theme`],
  [/^(.+) 선으로 바꿨어요$/, (_, name) => `Equipped ${trTerm(name)} line color`],
  [/^([\d,]+)원$/, (_, n) => `₩${n}`],
  [/^광고 보고 구슬 ([\d,]+)개 받기 · 오늘 (\d+)번 남음$/, (_, n, l) => `Watch Ad for ${n} Beads · ${l} left today`],
  [/^(.+)를 샀어요 · 구슬 ([\d,]+)개도 받았어요$/, (_, name, b) => `Purchased ${trTerm(name)} · +${b} Beads`],
  [/^구슬 ([\d,]+)개를 받았어요$/, (_, n) => `Received ${n} Beads`],

  // Daily draw & attendance
  [/^(.+) 아이템 1개$/, (_, item) => `1× ${trTerm(item)}`],
  [/^구슬 ([\d,]+)개$/, (_, n) => `${n} Beads`],
  [/^(.+)를 받았어요\.$/, (_, prize, sub) => `You won ${sub(prize)}!`],
  [/^광고 보고 한 번 더 · 오늘 (\d+)번 남음$/, (_, l) => `Watch Ad to Draw Again · ${l} left`],
  [/^(\d+)일$/, (_, n) => `Day ${n}`],
  [/^(\d+)일째 이어서 왔어요\. 하루도 빠지지 않으면 보상이 커져요\.$/, (_, n) => `Day ${n} streak! Keep logging in for bigger rewards.`],
  [/^구슬 ([\d,]+)개(?: · (.+) 아이템 1개)?를 받았어요$/, (_, b, item) => (item ? `Received ${b} Beads · 1× ${trTerm(item)}` : `Received ${b} Beads`)],

  // Rankings & challenges & stage grid
  [/^([\d,]+)단계$/, (_, n) => `Stage ${n}`],
  [/^([\d,]+)명$/, (_, n) => `${n} ${plural(n, 'player', 'players')}`],
  [/^(오늘|끝없이|스테이지) 순위 ([\d,]+)위 · ([\d,]+)명 중$/, (_, b, r, t) => `${trTerm(b)} Rank #${r} of ${t}`],
  [/^(.+)의 ([\d,]+)점$/, (_, name, s) => `${trName(name)} scored ${s}`],
  [/^스테이지 (\d+), 별 (\d+)개$/, (_, n, g) => `Stage ${n}, ${g} ${plural(g, 'star', 'stars')}`],
  [/^진행 중인 스테이지 (\d+) 판이 있어요 · 한 번 더 누르면 새로 시작해요$/, (_, n) => `Stage ${n} is in progress · Tap again to start fresh`],

  // Share messages
  [/^잇셈 오늘의 퍼즐 ([\d-]+)$/, (_, d) => `Itsem Daily Puzzle ${d}`],
  [/^(.+)잇셈 도전장 · ([\d,]+)점\n같은 판에서 시작해 이 점수를 넘어 보세요$/, (_, from, s) => `${from.replace(/의\s*$/, '’s ')}Itsem Challenge · ${s} pts\nStart on the exact same board and beat this score!`],
  [/^잇셈 도전장 · ([\d,]+)점\n같은 판에서 시작해 이 점수를 넘어 보세요$/, (_, s) => `Itsem Challenge · ${s} pts\nStart on the exact same board and beat this score!`],
  [/^([^\n]+)\n([\d,]+)점 · 가장 긴 연결 (\d+)칸 · 최고 연속 (\d+)번 · 미션 (\d+)개$/, (_, title, s, c, st, m, sub) => `${sub(title)}\n${s} pts · Best Chain ${c} · Best Streak ${st} · ${m} Missions`],

  // Stand-in countdown & generic unit counters (keep last so specific rules win)
  [/^(\d+)초 남았어요$/, (_, s) => `${s}s remaining`],
  [/^(\d+)칸$/, (_, n) => `${n} ${plural(n, 'tile', 'tiles')}`],
  [/^([\d,]+)번$/, (_, n) => `${n}×`],
  [/^([\d,]+)개$/, (_, n) => `${n}`],
];

export default {
  code: 'en',
  locale: 'en-US',
  title: 'Itsem — Number Chain Puzzle',
  metaDescription: 'Minimal number-chain puzzle: link adjacent tiles to match the target sum.',
  appTitle: 'ITSEM',
  exact: EXACT,
  patterns: PATTERNS,
};
