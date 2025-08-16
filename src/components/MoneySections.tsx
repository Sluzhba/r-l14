import React, { useState, useRef } from 'react';
import { IdleTimerProvider, useIdleTimer } from 'react-idle-timer';
const GOAL_GROWTH = 50;
import { FaMoneyBillWave, FaPlus } from 'react-icons/fa';
import { HexColorPicker } from 'react-colorful';
import { toast } from 'react-toastify';

import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

// Функция для расчета скорости и стоимости блока по цвету
function getBlockParams(color: string) {
  // Чем ярче цвет (ближе к белому), тем дороже и быстрее блок
  // Используем простую формулу: сумма RGB
  const rgb = color.match(/[\da-f]{2}/gi)?.map((x) => parseInt(x, 16)) || [0,0,0];
  const brightness = rgb.reduce((a, b) => a + b, 0); // 0..765
  // minSpeed = 0.1, maxSpeed = 10
  const speed = 0.1 + (brightness / 765) * 9.9;
  // minCost = 10, maxCost = 1000
  const cost = 10 + (brightness / 765) * 990;
  return { speed: +speed.toFixed(2), cost: Math.round(cost) };
}

interface Block {
  id: number;
  color: string;
  money: number;
}

const DEFAULT_COLOR = '#4caf50';

function MoneySectionsInner({onRestart}:{onRestart:()=>void}) {

  const [blocks, setBlocks] = useState<Block[]>([
    { id: 1, color: DEFAULT_COLOR, money: 0 },
  ]);
  const [mainMoney, setMainMoney] = useState(0);
  const [newColor, setNewColor] = useState(DEFAULT_COLOR);
  const [balanceHistory, setBalanceHistory] = useState<number[]>([]);
  const [unsavedHistory, setUnsavedHistory] = useState<number[]>([]);
  const [timeLabels, setTimeLabels] = useState<string[]>([]);
  const [win, setWin] = useState(false);
  const [autoRestart, setAutoRestart] = useState(false);
  const [idleCountdown, setIdleCountdown] = useState(10);
  const idleActive = win;
  const tick = useRef(0);
  // React Idle Timer только при победе
  // Idle Timer с отсчетом
  useIdleTimer({
    timeout: 10000,
    onIdle: () => {
      if (!idleActive) return;
      setAutoRestart(true);
      setIdleCountdown(10);
      let count = 10;
      const timer = setInterval(() => {
        count--;
        setIdleCountdown(count);
        if (count <= 0) {
          clearInterval(timer);
          onRestart();
          setAutoRestart(false);
        }
      }, 1000);
    },
    debounce: 500,
    disabled: !idleActive,
  });


  React.useEffect(() => {
    const interval = setInterval(() => {
      setBlocks((prevBlocks) => {
        const updated = prevBlocks.map((block) => {
          const { speed } = getBlockParams(block.color);
          return { ...block, money: block.money + speed };
        });
        // Статистика дохода
        tick.current += 1;
        // Берём актуальные mainMoney и несобранные монеты
        setBalanceHistory((prev) => {
          return [...prev.slice(-29), Number(document.getElementById('main-money')?.textContent) || 0];
        });
        setUnsavedHistory((prev) => {
          const unsaved = updated.reduce((sum, b) => sum + b.money, 0);
          return [...prev.slice(-29), unsaved];
        });
        setTimeLabels((prev) => {
          const label = `${tick.current}s`;
          return [...prev.slice(-29), label];
        });
        // Проверка цели
        const totalGrowth = updated.reduce((sum, b) => sum + getBlockParams(b.color).speed, 0);
        if (!win && totalGrowth >= GOAL_GROWTH) {
          setWin(true);
        }
        return updated;
      });
    }, 1000);
    return () => {
      clearInterval(interval);
      setBalanceHistory([]);
      setUnsavedHistory([]);
      setTimeLabels([]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win]);

  const collectMoney = (id: number) => {
    const block = blocks.find((b) => b.id === id);
    if (!block) return;
    const collected = Math.floor(block.money);
    if (collected > 0) {
      setMainMoney((m) => m + collected);
      toast.success(`Зібрано ${collected} монет!`);
    }
    setBlocks((prev) => prev.map((b) => b.id === id ? { ...b, money: 0 } : b));
  };

  const addBlock = () => {
    const { cost } = getBlockParams(newColor);
    if (mainMoney < cost) {
      toast.error('Недостатньо грошей для покупки блоку!');
      return;
    }
    setMainMoney((m) => m - cost);
    setBlocks((prev) => [
      ...prev,
      { id: Date.now(), color: newColor, money: 0 },
    ]);
    toast.success('Блок куплено!');
  };

  return (
    <div style={{ maxWidth: 500, margin: '0 auto', padding: 24, position: 'relative' }}>
      <div style={{ position: 'absolute', right: 16, top: 16, fontSize: 14, color: '#888' }}>
        Ціль: приріст {GOAL_GROWTH}/сек
      </div>
      {win && (
        <>
          <div style={{
            position: 'absolute',
            left: 0, right: 0, top: 0, bottom: 0,
            background: 'rgba(255,255,255,0.95)',
            zIndex: 10,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          }}>
            <h2 style={{ color: '#4caf50', marginBottom: 16 }}>🎉 Ви досягли цілі!</h2>
            <button onClick={onRestart} style={{
              background: '#4caf50', color: '#fff', border: 'none', borderRadius: 8,
              padding: '12px 32px', fontSize: 18, fontWeight: 'bold', cursor: 'pointer',
            }}>Почати заново</button>
          </div>
          {autoRestart && (
            <div style={{
              position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
              background: 'rgba(255,255,255,0.85)', zIndex: 11,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#888',
            }}>
              Неактивність... Гра перезапуститься через {idleCountdown} сек
            </div>
          )}
        </>
      )}
      <h2 style={{ textAlign: 'center' }}>💸 Клікер-ферма</h2>
      <div style={{ fontSize: 20, marginBottom: 8, textAlign: 'center' }}>
        Ваш баланс: <b id="main-money">{mainMoney}</b> монет
      </div>
      <div style={{ fontSize: 16, marginBottom: 16, textAlign: 'center', color: '#4caf50', fontWeight: 500 }}>
        Поточний приріст: <b>{blocks.reduce((sum, b) => sum + getBlockParams(b.color).speed, 0).toFixed(2)}</b>/сек
        {win ? null : (
          <span style={{ color: '#888', marginLeft: 12 }}>
            До цілі: <b>{(GOAL_GROWTH - blocks.reduce((sum, b) => sum + getBlockParams(b.color).speed, 0)).toFixed(2)}</b>/сек
          </span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {blocks.map((block) => {
          const { speed, cost } = getBlockParams(block.color);
          return (
            <div key={block.id} style={{
              background: block.color,
              borderRadius: 12,
              padding: 18,
              boxShadow: '0 2px 8px rgba(0,0,0,0.10)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#fff',
              fontWeight: 'bold',
            }}>
              <span>
                <FaMoneyBillWave style={{ marginRight: 8 }} />
                {block.money.toFixed(1)} монет
                <span style={{ fontSize: 14, marginLeft: 12 }}>
                  (+{speed}/сек)
                </span>
              </span>
              <button
                style={{
                  background: 'rgba(0,0,0,0.18)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 18px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: 16,
                }}
                onClick={() => collectMoney(block.id)}
              >
                Зібрати
              </button>
            </div>
          );
        })}
      </div>
      <div style={{ margin: '32px 0 0 0', textAlign: 'center' }}>
        <h4>Купити новий блок</h4>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
          <HexColorPicker color={newColor} onChange={setNewColor} />
          <div>
            <div>Колір: <span style={{ fontWeight: 'bold' }}>{newColor}</span></div>
            <div>Вартість: <b>{getBlockParams(newColor).cost}</b></div>
            <div>Швидкість: <b>+{getBlockParams(newColor).speed}/сек</b></div>
            <button
              style={{
                marginTop: 8,
                background: newColor,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 18px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
              onClick={addBlock}
            >
              <FaPlus /> Купити
            </button>
          </div>
        </div>
      </div>
      {/* График дохода */}
      <div style={{ marginTop: 40, background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', padding: 16 }}>
        <h4 style={{ textAlign: 'center', marginBottom: 12 }}>� Баланс та незібрані монети</h4>
  <Bar
          data={{
            labels: timeLabels,
            datasets: [
              {
                label: 'Баланс',
                data: balanceHistory,
                backgroundColor: '#4caf50',
              },
              {
                label: 'Незібрані монети',
                data: unsavedHistory,
                backgroundColor: '#ff9800',
              },
            ],
          }}
          options={{
            responsive: true,
            plugins: {
              legend: { display: true },
              title: { display: false },
            },
            scales: {
              x: { title: { display: true, text: 'Час' }, stacked: true },
              y: { title: { display: true, text: 'Монети' }, beginAtZero: true, stacked: true },
            },
          }}
          height={180}
        />
      </div>
    </div>
  );
}

export default function MoneySections() {
  const [gameKey, setGameKey] = useState(0);
  return (
    <IdleTimerProvider timeout={5000}>
      <MoneySectionsInner key={gameKey} onRestart={() => setGameKey(k => k + 1)} />
    </IdleTimerProvider>
  );
}
