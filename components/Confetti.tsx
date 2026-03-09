import React from 'react';

const Confetti: React.FC = () => {
    const confettiCount = 50;
    const confetti = [];

    for (let i = 0; i < confettiCount; i++) {
        const style = {
            '--x': `${Math.random() * 100}vw`,
            '--y': `${Math.random() * 100}vh`,
            '--r': `${Math.random() * 360}deg`,
            '--d': `${Math.random() * 1 + 1}s`,
            '--bg': `hsl(${Math.random() * 360}, 100%, 50%)`,
        };
        confetti.push(<div key={i} className="confetti" style={style as React.CSSProperties}></div>);
    }

    return (
        <>
            <style>{ `
                .confetti {
                    position: absolute;
                    width: 10px;
                    height: 10px;
                    background: var(--bg);
                    top: -20px;
                    left: var(--x);
                    animation: fall var(--d) linear forwards;
                    opacity: 0;
                    pointer-events: none;
                }
                @keyframes fall {
                    to {
                        transform: translateY(110vh) rotate(var(--r));
                        opacity: 1;
                    }
                }
            `}</style>
            <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-50 overflow-hidden">
                {confetti}
            </div>
        </>
    );
};

export default Confetti;
