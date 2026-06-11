"use client";

import * as React from 'react';
import { motion } from 'framer-motion';

export function TestimonialCard({ handleShuffle, testimonial, position, id, author }: {
  handleShuffle: () => void;
  testimonial: string;
  position: string;
  id: number;
  author: string;
}) {
  const dragRef = React.useRef(0);
  const isFront = position === "front";

  return (
    <motion.div
      style={{
        zIndex: position === "front" ? 2 : position === "middle" ? 1 : 0,
        position: 'absolute', left: 0, top: 0,
        width: '100%', height: '100%',
        background: '#0f172a', borderRadius: 24,
        border: '2px solid rgba(34,179,193,0.3)',
        padding: '24px',
        backdropFilter: 'blur(10px)',
        display: 'grid',
        placeContent: 'center',
        gap: 20,
        cursor: isFront ? 'grab' : 'default'
      }}
      animate={{
        rotate: position === "front" ? -6 : position === "middle" ? 0 : 6,
        x: position === "front" ? "0%" : position === "middle" ? "33%" : "66%"
      }}
      drag={true}
      dragElastic={0.35}
      dragListener={isFront}
      dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
      onDragStart={(e) => { dragRef.current = e.clientX; }}
      onDragEnd={(e) => { if (dragRef.current - e.clientX > 150) handleShuffle(); dragRef.current = 0; }}
      transition={{ duration: 0.35 }}
    >
      <img src={`https://i.pravatar.cc/128?img=${id}`} alt={author} className="mx-auto h-24 w-24 rounded-full border-2 border-[#22b3c1] object-cover" />
      <p className="text-center text-base italic text-slate-300">"{testimonial}"</p>
      <p className="text-center text-sm font-medium text-[#22b3c1]">{author}</p>
    </motion.div>
  );
}