const defaultState = {
  player: { name:'นักผจญภัย', maxHP:40, hp:40, maxMP:10, mp:10, atk:5, def:2, level:1, exp:0, gold:0, items:[{id:'potion',name:'ยา HP',count:2,effect:{hp:20}}] },
  enemyIndex: 0
};
const enemies = [
  {name:'หนูป่า', maxHP:18, atk:3, def:0, exp:5, gold:3},
  {name:'ทหารราบ', maxHP:28, atk:5, def:1, exp:10, gold:8},
  {name:'บอสน้อย', maxHP:50, atk:8, def:2, exp:25, gold:30}
];

const el = id => document.getElementById(id);
let state = loadState() || JSON.parse(JSON.stringify(defaultState));
let currentEnemy = createEnemy(state.enemyIndex);
let defending=false, busy=false;

function render(){
  const p = state.player;
  el('playerName').textContent = p.name;
  el('playerLevel')?.textContent && (el('playerLevel').textContent = p.level);
  el('playerExp')?.textContent && (el('playerExp').textContent = p.exp);
  el('expForNext')?.textContent && (el('expForNext').textContent = expToNext(p.level));
  el('playerAtk')?.textContent && (el('playerAtk').textContent = p.atk);
  el('playerDef')?.textContent && (el('playerDef').textContent = p.def);

  el('playerHP').style.width = Math.max(0, Math.round((p.hp/p.maxHP)*100)) + '%';
  el('playerMP').style.width = Math.max(0, Math.round((p.mp/p.maxMP)*100)) + '%';

  el('enemyName').textContent = currentEnemy.name;
  el('enemyAtk').textContent && (el('enemyAtk').textContent = currentEnemy.atk);
  el('enemyDef').textContent && (el('enemyDef').textContent = currentEnemy.def);
  el('enemyHP').style.width = Math.max(0, Math.round((currentEnemy.hp/currentEnemy.maxHP)*100)) + '%';

  const itemsWrap = el('itemList');
  if(itemsWrap){
    itemsWrap.innerHTML = '';
    p.items.forEach(it=>{
      const btn = document.createElement('button');
      btn.className = 'btn-ghost';
      btn.textContent = `${it.name} (${it.count})`;
      if(it.count<=0) btn.disabled = true;
      btn.onclick = ()=> { useItem(it.id); render(); };
      itemsWrap.appendChild(btn);
    });
  }

  el('log') && (el('status') && (el('status').textContent = busy? 'กำลัง' : 'พร้อม'));
}

function appendLog(text){
  const log = el('log');
  if(!log) return;
  const p = document.createElement('div'); p.textContent = text; log.prepend(p);
}

function playerAttack(){ if(busy) return; busy=true;
  const p = state.player;
  const dmg = Math.max(0, p.atk - currentEnemy.def + randInt(-2,2));
  currentEnemy.hp -= dmg; appendLog(`คุณโจมตี ${currentEnemy.name} ทำ DMG ${dmg}`);
  checkEnemyDead();
  setTimeout(()=>{ if(!busy) return; enemyTurn(); }, 700);
  saveStateDebounced();
}

function playerDefend(){ if(busy) return; busy=true; defending=true; appendLog('คุณป้องกัน'); setTimeout(()=>{ enemyTurn(); }, 500); }

function playerSkill(){ if(busy) return;
  const p = state.player; if(p.mp < 4){ appendLog('MP ไม่พอ'); busy=false; return; }
  busy=true; p.mp -=4; const dmg = 12 + randInt(-3,3); currentEnemy.hp -= dmg; appendLog(`สกิลไฟ ทำ DMG ${dmg}`); checkEnemyDead();
  setTimeout(()=>{ if(!busy) return; enemyTurn(); }, 700); saveStateDebounced();
}

function useItem(id){
  if(busy) return;
  const p = state.player; const idx = p.items.findIndex(x=>x.id===id); if(idx<0) return;
  const it = p.items[idx]; if(it.count<=0){ appendLog('ไม่มีไอเท็ม'); return }
  it.count--; if(it.effect.hp){ p.hp = Math.min(p.maxHP, p.hp + it.effect.hp); appendLog(`ใช้ ${it.name} ฟื้น ${it.effect.hp}`) }
  saveStateDebounced(); render();
}

function enemyTurn(){
  if(currentEnemy.hp<=0){ busy=false; return }
  const p = state.player;
  const act = randInt(0,10) > 7 ? 'strong' : 'attack';
  if(act==='attack'){ let dmg = Math.max(0, currentEnemy.atk - p.def + randInt(-2,2)); if(defending){ dmg = Math.max(0,dmg-3); defending=false; appendLog('การป้องกันช่วยลดความเสียหาย'); } p.hp -= dmg; appendLog(`${currentEnemy.name} โจมตีคุณ ทำ DMG ${dmg}`) }
  else { currentEnemy.atk +=1; appendLog(`${currentEnemy.name} ดุดันขึ้น! (ATK +1)`) }
  checkPlayerDead(); busy=false; render(); saveStateDebounced();
}

function checkEnemyDead(){ if(currentEnemy.hp <= 0){ appendLog(`${currentEnemy.name} พ่ายแพ้! คุณได้ ${currentEnemy.exp} EXP`); const p = state.player; p.exp += currentEnemy.exp; p.gold += currentEnemy.gold; gainLevelIfNeeded(); busy=false } render() }
function checkPlayerDead(){ const p = state.player; if(p.hp <= 0){ appendLog('คุณพ่ายแพ้... รีเซ็ตเกม'); setTimeout(()=> resetGame(true), 800) } }

function gainLevelIfNeeded(){ const p = state.player; const need = expToNext(p.level); if(p.exp >= need){ p.exp -= need; p.level +=1; p.maxHP +=8; p.hp = p.maxHP; p.maxMP +=2; p.mp = p.maxMP; p.atk +=2; p.def +=1; appendLog(`เลเวลขึ้นเป็น ${p.level}`); } }

function expToNext(l){ return 10 + (l-1)*8 }
function createEnemy(i){ const b = enemies[i]; return { ...JSON.parse(JSON.stringify(b)), hp: b.maxHP } }
function nextEnemy(){ state.enemyIndex = (state.enemyIndex + 1) % enemies.length; currentEnemy = createEnemy(state.enemyIndex); appendLog(`พบ ${currentEnemy.name}`); render(); saveStateDebounced(); }
function resetGame(full=false){ if(full) state = JSON.parse(JSON.stringify(defaultState)); currentEnemy = createEnemy(state.enemyIndex); busy=false; defending=false; localStorage.removeItem('rpg_save'); appendLog('รีเซ็ตเกม'); render(); }
function randInt(a,b){ return Math.floor(Math.random()*(b-a+1)) + a; }

function saveState(){ try{ localStorage.setItem('rpg_save', JSON.stringify(state)); appendLog('บันทึกสำเร็จ'); }catch(e){ console.warn(e) } }
let saveTimer=null; function saveStateDebounced(){ if(saveTimer) clearTimeout(saveTimer); saveTimer = setTimeout(()=>{ saveState(); saveTimer=null }, 600); }
function loadState(){ try{ const s = localStorage.getItem('rpg_save'); return s? JSON.parse(s): null }catch(e){ return null } }

document.getElementById('btnAttack')?.addEventListener('click', ()=>{ playerAttack(); render() });
document.getElementById('btnDefend')?.addEventListener('click', ()=>{ playerDefend(); render() });
document.getElementById('btnSkill')?.addEventListener('click', ()=>{ playerSkill(); render() });
document.getElementById('btnNextEnemy')?.addEventListener('click', ()=> nextEnemy());
document.getElementById('btnSave')?.addEventListener('click', ()=> saveState());
document.getElementById('btnReset')?.addEventListener('click', ()=> resetGame(true));

render(); appendLog('เริ่มเกม — ยินดีต้อนรับ!'); (function applyLoaded(){ const p = state.player; p.hp = Math.min(p.maxHP, p.hp); p.mp = Math.min(p.maxMP, p.mp); render(); })();
