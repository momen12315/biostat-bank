const center = 352;
const floor = 285;
const unit = 103;
const scale = 530;
const density = (x: number) => Math.exp(-(x * x) / 2) / Math.sqrt(2 * Math.PI);
const height = (x: number) => scale * density(x);
const xAt = (x: number) => center + x * unit;
const curve = Array.from({length:121}, (_,i) => {
  const z = (i - 60) / 20;
  return `${i === 0 ? 'M' : 'L'}${xAt(z).toFixed(1)},${(floor - height(z)).toFixed(1)}`;
}).join(' ');
const barWidth = 42;
const bars = Array.from({ length: 13 }, (_, i) => {
  const z = ((i - 6) * barWidth) / unit;
  return { x: xAt(z) - barWidth / 2, h: height(z) * 0.86 };
});
const labels = ['μ − 2σ', 'μ − σ', 'μ', 'μ + σ', 'μ + 2σ'];

export function Distribution() {
  return (
    <svg className="distribution" viewBox="0 0 680 326" style={{ direction: 'ltr' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="histogram-fill" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#8ff8e3" stopOpacity=".67" />
          <stop offset="1" stopColor="#29ad9d" stopOpacity=".39" />
        </linearGradient>
      </defs>
      <g fill="url(#histogram-fill)" stroke="#a1ffee" strokeOpacity=".17" strokeWidth=".75">
        {bars.map(({ x, h }) => <rect key={x} x={x} y={floor - h} width={barWidth} height={h}/>)}
      </g>
      <path d={`M${center} ${floor - height(0)}V${floor}`} stroke="#d7fff9" strokeWidth="1.5" strokeDasharray="6 5"/>
      <path d={curve} fill="none" stroke="#f4fffc" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M43 45v240h611" fill="none" stroke="#d9f9f5" strokeWidth="2.2"/>
      <path d="m43 34-5.8 12h11.6ZM667 285l-13-6.2v12.4Z" fill="#d9f9f5"/>
      <g fill="#e4f9f6" fontFamily="Georgia, serif" fontSize="18">
        <text x="24" y="20" fontSize="23" fontStyle="italic">f(x)</text>
        {[0, 0.1, 0.2, 0.3, 0.4].map((tick) => (
          <g key={tick} transform={`translate(0 ${floor - tick * scale})`}>
            <path d="M43 0h7" stroke="#d9f9f5" strokeWidth="1.5"/>
            <text x="28" y="6" textAnchor="end">{tick.toFixed(1)}</text>
          </g>
        ))}
        {labels.map((label, i) => (
          <g key={label} transform={`translate(${xAt(i - 2)} ${floor})`}>
            <path d="M0-4v10" stroke="#d9f9f5" strokeWidth="1.5"/>
            <text y="29" textAnchor="middle" fontStyle="italic" fontSize="20">{label}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}
