'use client';

import React from 'react';

interface RegionData {
  name: string;
  value: number;
}

interface PakistanMapProps {
  data: RegionData[];
  metricName?: string;
}

const REGION_PATHS: Record<string, string> = {
  'Balochistan': "M 12,185 L 25,175 L 35,160 L 58,152 L 80,140 L 95,138 L 105,150 L 115,178 L 135,185 L 140,210 L 130,225 L 115,248 L 95,268 L 65,275 L 35,265 L 15,245 Z",
  'Sindh': "M 130,225 L 145,215 L 175,208 L 205,215 L 220,250 L 210,278 L 180,292 L 145,285 L 125,275 L 115,248 Z",
  'Punjab': "M 135,185 L 155,145 L 180,132 L 205,128 L 235,135 L 255,170 L 238,205 L 205,215 L 175,208 L 145,215 L 135,185 Z",
  'KPK': "M 95,138 L 110,105 L 135,85 L 165,92 L 182,118 L 180,132 L 155,145 L 135,185 L 115,178 L 95,138 Z",
  'Capital': "M 172,125 A 2,2 0 1,1 176,125 A 2,2 0 1,1 172,125",
  'Gilgit Baltistan': "M 165,92 L 195,45 L 245,40 L 285,75 L 275,108 L 235,135 L 205,128 L 182,118 Z",
  'Azad Kashmir': "M 182,118 L 205,128 L 235,135 L 238,110 L 210,95 Z"
};

const VIEWBOX = "0 0 300 300";

export default function PakistanMap({ data, metricName = 'Value' }: PakistanMapProps) {
  const maxVal = Math.max(...data.map(d => d.value), 1);
  
  const getFillColor = (regionName: string) => {
    const item = data.find(d => 
      d.name.toLowerCase().includes(regionName.toLowerCase()) || 
      regionName.toLowerCase().includes(d.name.toLowerCase())
    );
    if (!item) return '#01411C';
    
    const intensity = item.value / maxVal;
    const lightness = 25 + (intensity * 60);
    return `hsl(146, 97%, ${lightness}%)`;
  };

  const getTooltip = (regionName: string) => {
    const item = data.find(d => 
      d.name.toLowerCase().includes(regionName.toLowerCase()) || 
      regionName.toLowerCase().includes(d.name.toLowerCase())
    );
    return item ? `${regionName}: ${item.value.toLocaleString()}` : `${regionName}: No data`;
  };

  return (
    <div className="relative w-full aspect-square max-w-[450px] mx-auto bg-[#01411C] rounded-3xl p-6 shadow-2xl border-4 border-white/20 overflow-hidden">
      {/* Background SVG Map */}
      <svg viewBox={VIEWBOX} className="w-full h-full drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)] opacity-90">
        {Object.entries(REGION_PATHS).map(([name, path]) => (
          <g key={name} className="group">
            <path
              d={path}
              fill={getFillColor(name)}
              stroke="white"
              strokeWidth="1"
              strokeOpacity="0.2"
              className="transition-all duration-700 hover:fill-white hover:stroke-opacity-100 cursor-pointer"
            >
              <title>{getTooltip(name)}</title>
            </path>
            {['Punjab', 'Sindh', 'Balochistan', 'KPK', 'Gilgit Baltistan', 'Azad Kashmir'].includes(name) && (
              <text
                x={
                  name === 'Balochistan' ? 60 : 
                  name === 'Sindh' ? 160 : 
                  name === 'Punjab' ? 185 : 
                  name === 'KPK' ? 125 :
                  name === 'Gilgit Baltistan' ? 200 : 195
                }
                y={
                  name === 'Balochistan' ? 210 : 
                  name === 'Sindh' ? 255 : 
                  name === 'Punjab' ? 175 : 
                  name === 'KPK' ? 145 :
                  name === 'Gilgit Baltistan' ? 70 : 115
                }
                fill={data.find(d => d.name.toLowerCase().includes(name.toLowerCase())) ? "#01411C" : "white"}
                fontSize={name.includes(' ') ? "6" : "7"}
                fontWeight="900"
                className="pointer-events-none uppercase tracking-tighter"
              >
                {name === 'Gilgit Baltistan' ? 'Gilgit' : name === 'Azad Kashmir' ? 'Kashmir' : name}
              </text>
            )}
          </g>
        ))}
      </svg>

      {/* Overlay Elements (High Z-Index) */}
      <div className="absolute top-8 left-8 select-none z-10 pointer-events-none">
         <div className="text-white font-black text-4xl tracking-tighter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">PAKISTAN</div>
         <svg width="70" height="70" viewBox="0 0 100 100" fill="white" className="drop-shadow-lg">
            <path d="M40,10 A40,40 0 1,0 40,90 A35,35 0 1,1 40,10 Z" />
            <polygon points="65,35 70,48 83,48 73,57 77,70 65,61 53,70 57,57 47,48 60,48" transform="rotate(15, 65, 50)" />
         </svg>
      </div>

      <div className="absolute bottom-8 right-8 text-right z-10 pointer-events-none">
        <div className="text-white/80 text-[10px] font-bold uppercase tracking-[0.3em] mb-1 drop-shadow-md">Regional Analytics Dashboard</div>
        <div className="text-white text-4xl font-black uppercase tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] leading-none">{metricName.replace(/_/g, ' ')}</div>
      </div>
      
      {/* Data Legend */}
      <div className="absolute top-8 right-8 space-y-2 bg-black/40 p-4 rounded-2xl backdrop-blur-md border border-white/10 z-10">
        {['Punjab', 'Sindh', 'Balochistan', 'KPK'].map(name => {
          const item = data.find(d => d.name.toLowerCase().includes(name.toLowerCase()));
          return (
            <div key={name} className="flex items-center gap-3 text-[10px] text-white">
              <div className="w-2.5 h-2.5 rounded-full border border-white/50" style={{ backgroundColor: getFillColor(name) }} />
              <span className="font-bold uppercase tracking-tighter">{name}</span>
              <span className="font-mono text-white/90 ml-1">{item ? item.value.toLocaleString() : '0'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
