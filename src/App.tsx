/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Timer, Play, RotateCcw, Hammer, Zap } from 'lucide-react';

const GRID_SIZE = 9;
const GAME_DURATION = 60; // seconds (longer for a very relaxed pace)
const INITIAL_SPEED = 3000; // ms (very slow start - 3 seconds)

export default function App() {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('whack-a-mole-highscore');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [isActive, setIsActive] = useState(false);
  const [activeMole, setActiveMole] = useState<number | null>(null);
  const [isWhacked, setIsWhacked] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const moleTimerRef = useRef<NodeJS.Timeout | null>(null);

  const spawnMole = useCallback(() => {
    if (!isActive) return;
    
    // Calculate speed based on score to increase difficulty (extremely slow scaling)
    const speed = Math.max(1500, INITIAL_SPEED - Math.floor(score / 10) * 20);
    
    const nextMole = Math.floor(Math.random() * GRID_SIZE);
    setActiveMole(nextMole);
    setIsWhacked(null);

    moleTimerRef.current = setTimeout(() => {
      setActiveMole(null);
      // Wait a bit before spawning next one
      setTimeout(spawnMole, Math.random() * 500 + 200);
    }, speed);
  }, [isActive, score]);

  const startGame = () => {
    setScore(0);
    setTimeLeft(GAME_DURATION);
    setIsActive(true);
    setCombo(0);
    setActiveMole(null);
    setIsWhacked(null);
  };

  const endGame = useCallback(() => {
    setIsActive(false);
    setActiveMole(null);
    if (timerRef.current) clearInterval(timerRef.current);
    if (moleTimerRef.current) clearTimeout(moleTimerRef.current);

    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('whack-a-mole-highscore', score.toString());
    }
  }, [score, highScore]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      spawnMole();
    } else if (timeLeft === 0) {
      endGame();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (moleTimerRef.current) clearTimeout(moleTimerRef.current);
    };
  }, [isActive, timeLeft, endGame, spawnMole]);

  const handleWhack = (index: number) => {
    if (!isActive || index !== activeMole || isWhacked !== null) return;

    setIsWhacked(index);
    setScore((prev) => prev + 1 + Math.floor(combo / 5));
    setCombo((prev) => prev + 1);
    
    // Clear current mole timer to spawn next one faster
    if (moleTimerRef.current) {
      clearTimeout(moleTimerRef.current);
      setTimeout(spawnMole, 100);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-4 font-sans select-none">
      {/* Header / Stats */}
      <div className="w-full max-w-md mb-8 space-y-4">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-stone-800 tracking-tighter uppercase italic">
              Whack!
            </h1>
            <p className="text-stone-500 font-medium text-sm uppercase tracking-widest">Mole Adventure</p>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-2 text-stone-400 text-xs font-bold uppercase tracking-wider">
              <Trophy size={14} /> High Score
            </div>
            <div className="text-2xl font-black text-stone-800">{highScore}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-200 flex items-center gap-4">
            <div className="bg-emerald-100 p-2 rounded-xl text-emerald-600">
              <Zap size={24} fill="currentColor" />
            </div>
            <div>
              <div className="text-xs font-bold text-stone-400 uppercase tracking-wider">Score</div>
              <div className="text-2xl font-black text-stone-800">{score}</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-200 flex items-center gap-4">
            <div className="bg-amber-100 p-2 rounded-xl text-amber-600">
              <Timer size={24} />
            </div>
            <div>
              <div className="text-xs font-bold text-stone-400 uppercase tracking-wider">Time</div>
              <div className="text-2xl font-black text-stone-800">{timeLeft}s</div>
            </div>
          </div>
        </div>
      </div>

      {/* Game Grid */}
      <div className="relative">
        <div className="grid grid-cols-3 gap-4 bg-stone-800 p-6 rounded-[2.5rem] shadow-2xl border-b-8 border-stone-900">
          {Array.from({ length: GRID_SIZE }).map((_, i) => (
            <div
              key={i}
              className="relative w-24 h-24 sm:w-28 sm:h-28 bg-stone-900 rounded-full overflow-hidden shadow-inner cursor-crosshair"
              onClick={() => handleWhack(i)}
            >
              {/* Hole shadow */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-transparent pointer-events-none" />
              
              <AnimatePresence>
                {activeMole === i && (
                  <motion.div
                    initial={{ y: 100 }}
                    animate={{ y: isWhacked === i ? 100 : 0 }}
                    exit={{ y: 100 }}
                    transition={{ type: 'spring', damping: 15, stiffness: 200 }}
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <div className="relative">
                      {/* Mole Body */}
                      <div className="w-16 h-20 bg-stone-600 rounded-t-full border-t-4 border-stone-500 shadow-lg flex flex-col items-center pt-4">
                        {/* Eyes */}
                        <div className="flex gap-3 mb-1">
                          <div className="w-2 h-2 bg-black rounded-full" />
                          <div className="w-2 h-2 bg-black rounded-full" />
                        </div>
                        {/* Nose */}
                        <div className="w-3 h-2 bg-pink-400 rounded-full" />
                      </div>
                      
                      {/* Whack Effect */}
                      {isWhacked === i && (
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1.5, opacity: 1 }}
                          className="absolute -top-4 -left-4 text-amber-400 z-10"
                        >
                          <Zap size={48} fill="currentColor" />
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        {/* Overlay for Start/End */}
        {!isActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-100/80 backdrop-blur-sm rounded-[2.5rem] z-20">
            <div className="text-center p-8 bg-white rounded-3xl shadow-xl border border-stone-200 max-w-[80%]">
              <h2 className="text-2xl font-black text-stone-800 mb-2">
                {timeLeft === 0 ? 'Game Over!' : 'Ready?'}
              </h2>
              {timeLeft === 0 && (
                <p className="text-stone-500 mb-6 font-medium">
                  Final Score: <span className="text-emerald-600 font-bold">{score}</span>
                </p>
              )}
              <button
                onClick={startGame}
                className="flex items-center gap-2 bg-stone-800 text-white px-8 py-4 rounded-2xl font-bold hover:bg-stone-700 transition-colors shadow-lg active:scale-95"
              >
                {timeLeft === 0 ? <RotateCcw size={20} /> : <Play size={20} />}
                {timeLeft === 0 ? 'Play Again' : 'Start Game'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Instructions */}
      <div className="mt-12 text-center">
        <div className="flex items-center justify-center gap-2 text-stone-400 mb-2">
          <Hammer size={16} />
          <span className="text-xs font-bold uppercase tracking-widest">How to play</span>
        </div>
        <p className="text-stone-500 text-sm max-w-xs">
          Click the moles as they pop up! Speed increases as you score higher. 
          Get combos for bonus points!
        </p>
      </div>

      {/* Combo Indicator */}
      <AnimatePresence>
        {combo > 0 && isActive && (
          <motion.div
            key={combo}
            initial={{ opacity: 0, y: 20, scale: 0.5 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            className="fixed bottom-12 right-12 bg-amber-400 text-stone-900 px-4 py-2 rounded-full font-black italic shadow-lg"
          >
            {combo} COMBO!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
