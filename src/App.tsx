import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { MainMenu } from './components/MainMenu';
import { Modals } from './components/Modals';
import { GameOverOverlay, PauseOverlay, VictoryOverlay } from './components/OverlayScreens';
import { TouchControls } from './components/TouchControls';
import { SoundEngine } from './game/audio';
import { SolaraGameEngine } from './game/engine';
import { LEVELS } from './game/levels';
import {
  loadSaveData,
  persistSaveData,
  recordLevelOutcome,
  resetSaveData,
} from './game/storage';
import {
  GameSettings,
  GameToast,
  HudSnapshot,
  LevelResult,
  ModalType,
  SaveData,
  ScreenMode,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  levelId: 1,
  levelName: LEVELS[0].name,
  health: 3,
  maxHealth: 3,
  lives: 3,
  score: 0,
  coins: 0,
  totalCoins: LEVELS[0].coins.length,
  relics: 0,
  totalRelics: LEVELS[0].relics.length,
  enemiesDefeated: 0,
  elapsedTime: 0,
  combo: 0,
  dashCooldown: 0,
  progress: 0,
  powerUps: { shield: false, speedTimer: 0, magnetTimer: 0 },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SolaraGameEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [screen, setScreen] = useState<ScreenMode>('menu');
  const screenRef = useRef<ScreenMode>(screen);
  screenRef.current = screen;

  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastResult, setLastResult] = useState<LevelResult | null>(null);
  const [toast, setToast] = useState<GameToast | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const showToast = useCallback(
    (title: string, subtitle: string | undefined, kind: GameToast['kind']) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), title, subtitle, kind });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2500);
    },
    []
  );

  // Detect touch capability / narrow mobile screen for auto touch controls
  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(coarse || hasTouch || window.innerWidth < 768);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  // Mount persistent Three.js Engine once inside dedicated isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const sound = new SoundEngine();
    sound.applySettings(saveRef.current.settings);
    soundRef.current = sound;

    const engine = new SolaraGameEngine(mount, sound, saveRef.current.settings, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onLevelComplete: (rawResult, runStats) => {
        const prevBest = saveRef.current.levels[rawResult.levelId]?.bestScore ?? 0;
        const { save: updatedSave, newlyUnlocked } = recordLevelOutcome(
          saveRef.current,
          rawResult,
          runStats
        );
        const finalResult: LevelResult = {
          ...rawResult,
          isNewBest: rawResult.score > prevBest,
          unlockedAchievements: newlyUnlocked.map((a) => a.title),
        };
        setSave(updatedSave);
        setLastResult(finalResult);
        setScreen('victory');
      },
      onGameOver: (rawResult, runStats) => {
        const { save: updatedSave } = recordLevelOutcome(saveRef.current, rawResult, runStats);
        setSave(updatedSave);
        setLastResult(rawResult);
        setScreen('gameover');
      },
      onToast: (title, subtitle, kind) => {
        showToast(title, subtitle, kind);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      sound.dispose();
      engineRef.current = null;
      soundRef.current = null;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [showToast]);

  // Sync audio & engine settings whenever save.settings updates
  useEffect(() => {
    soundRef.current?.applySettings(save.settings);
    engineRef.current?.applySettings(save.settings);
  }, [save.settings]);

  // Keyboard + Mouse-Drag Camera Controls
  useEffect(() => {
    const keys = new Set<string>();
    let dragging = false;
    let lastMouseX = 0;

    const updateMoveVector = () => {
      const engine = engineRef.current;
      if (!engine) return;
      let mx = 0;
      let mz = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
      engine.input.moveX = mx;
      engine.input.moveZ = mz;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore keyboard shortcuts while typing inside an input
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (screenRef.current === 'playing') {
          engineRef.current?.setPaused(true);
          setScreen('paused');
        } else if (screenRef.current === 'paused') {
          setActiveModal(null);
          engineRef.current?.setPaused(false);
          setScreen('playing');
        }
        return;
      }

      if (screenRef.current !== 'playing') return;

      const engine = engineRef.current;
      if (!engine) return;

      if (!e.repeat && (e.code === 'Space' || e.code === 'KeyK')) {
        engine.input.jumpPressed = true;
        engine.input.jumpHeld = true;
      }
      if (!e.repeat && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyJ')) {
        engine.input.dashPressed = true;
      }
      if (e.code === 'KeyQ') {
        engine.input.cameraYawDelta -= 0.12;
      }
      if (e.code === 'KeyE') {
        engine.input.cameraYawDelta += 0.12;
      }

      keys.add(e.code);
      updateMoveVector();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      const engine = engineRef.current;
      if (engine) {
        if (e.code === 'Space' || e.code === 'KeyK') {
          engine.input.jumpHeld = false;
        }
      }
      updateMoveVector();
    };

    const onBlur = () => {
      keys.clear();
      if (engineRef.current) {
        engineRef.current.input.moveX = 0;
        engineRef.current.input.moveZ = 0;
        engineRef.current.input.jumpHeld = false;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (screenRef.current !== 'playing') return;
      if ((e.target as HTMLElement)?.tagName === 'CANVAS') {
        dragging = true;
        lastMouseX = e.clientX;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!dragging || screenRef.current !== 'playing') return;
      const dx = e.clientX - lastMouseX;
      lastMouseX = e.clientX;
      if (engineRef.current) {
        engineRef.current.input.cameraYawDelta -= dx * 0.0055;
      }
    };

    const onMouseUp = () => {
      dragging = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  // Handlers
  const startLevel = useCallback((levelId: number) => {
    soundRef.current?.unlock();
    soundRef.current?.playClick();
    setActiveModal(null);
    setLastResult(null);
    setScreen('playing');
    engineRef.current?.startLevel(levelId);
  }, []);

  const handlePlay = useCallback(() => {
    startLevel(1);
  }, [startLevel]);

  const handleContinue = useCallback(() => {
    startLevel(saveRef.current.lastPlayedLevel);
  }, [startLevel]);

  const handlePause = useCallback(() => {
    soundRef.current?.playClick();
    engineRef.current?.setPaused(true);
    setScreen('paused');
  }, []);

  const handleResume = useCallback(() => {
    soundRef.current?.playClick();
    setActiveModal(null);
    engineRef.current?.setPaused(false);
    setScreen('playing');
  }, []);

  const handleReturnMenu = useCallback(() => {
    soundRef.current?.playClick();
    soundRef.current?.stopMusic();
    setActiveModal(null);
    setLastResult(null);
    setScreen('menu');
    engineRef.current?.showMenuBackdrop(saveRef.current.lastPlayedLevel);
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        settings: { ...prev.settings, ...partial },
      };
      persistSaveData(next);
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    soundRef.current?.unlock();
    const nextEnabled = !saveRef.current.settings.soundEnabled;
    handleUpdateSettings({ soundEnabled: nextEnabled });
    if (nextEnabled) {
      soundRef.current?.playClick();
    }
  }, [handleUpdateSettings]);

  const handleUpdatePlayerName = useCallback((name: string) => {
    setSave((prev) => {
      const next: SaveData = { ...prev, playerName: name };
      persistSaveData(next);
      return next;
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    soundRef.current?.playClick();
    const fresh = resetSaveData();
    setSave(fresh);
  }, []);

  const showTouchControls =
    screen === 'playing' &&
    (save.settings.touchControls === 'always' ||
      (save.settings.touchControls === 'auto' && isTouchDevice));

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b1020]">
      {/* Isolated Full-Viewport WebGL Container (never re-created on React state changes) */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 z-0 h-full w-full"
        aria-label="Solara 3D Game Viewport"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1020]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-white/15 bg-[#121c33] p-6">
            <h2 className="font-display text-lg font-bold text-white">Graphics Context Interrupted</h2>
            <p className="mt-2 text-xs text-slate-300">
              Your browser paused WebGL rendering. Waiting to restore the 3D scene automatically.
            </p>
          </div>
        </div>
      )}

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenu
          save={save}
          onPlay={handlePlay}
          onContinue={handleContinue}
          onOpenModal={(m) => {
            soundRef.current?.unlock();
            soundRef.current?.playClick();
            setActiveModal(m);
          }}
          onToggleSound={handleToggleSound}
        />
      )}

      {/* Live Gameplay HUD & Touch Controls */}
      {screen === 'playing' && (
        <>
          <GameHUD
            hud={hud}
            soundEnabled={save.settings.soundEnabled}
            showDesktopHints={!showTouchControls}
            toast={toast}
            onToggleSound={handleToggleSound}
            onPause={handlePause}
          />
          {showTouchControls && (
            <TouchControls
              dashCooldown={hud.dashCooldown}
              onMove={(x, z) => {
                if (engineRef.current) {
                  engineRef.current.input.moveX = x;
                  engineRef.current.input.moveZ = z;
                }
              }}
              onJumpStart={() => {
                if (engineRef.current) {
                  engineRef.current.input.jumpPressed = true;
                  engineRef.current.input.jumpHeld = true;
                }
              }}
              onJumpEnd={() => {
                if (engineRef.current) {
                  engineRef.current.input.jumpHeld = false;
                }
              }}
              onDash={() => {
                if (engineRef.current) {
                  engineRef.current.input.dashPressed = true;
                }
              }}
            />
          )}
        </>
      )}

      {/* Pause Overlay */}
      {screen === 'paused' && (
        <PauseOverlay
          levelId={hud.levelId}
          levelName={hud.levelName}
          soundEnabled={save.settings.soundEnabled}
          onResume={handleResume}
          onRestart={() => startLevel(hud.levelId)}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => {
            soundRef.current?.playClick();
            setActiveModal('settings');
          }}
          onMainMenu={handleReturnMenu}
        />
      )}

      {/* Victory Overlay */}
      {screen === 'victory' && lastResult && (
        <VictoryOverlay
          result={lastResult}
          onNextLevel={() => startLevel(Math.min(LEVELS.length, lastResult.levelId + 1))}
          onReplay={() => startLevel(lastResult.levelId)}
          onMainMenu={handleReturnMenu}
        />
      )}

      {/* Game Over Overlay */}
      {screen === 'gameover' && lastResult && (
        <GameOverOverlay
          result={lastResult}
          onRetry={() => startLevel(lastResult.levelId)}
          onLevelSelect={() => {
            soundRef.current?.playClick();
            setActiveModal('levels');
          }}
          onMainMenu={handleReturnMenu}
        />
      )}

      {/* Modals (Level Select, Settings, Instructions, Leaderboard, Missions) */}
      <Modals
        activeModal={activeModal}
        save={save}
        onClose={() => {
          soundRef.current?.playClick();
          setActiveModal(null);
        }}
        onSelectLevel={(id) => startLevel(id)}
        onUpdateSettings={handleUpdateSettings}
        onUpdatePlayerName={handleUpdatePlayerName}
        onResetProgress={handleResetProgress}
      />
    </div>
  );
}
