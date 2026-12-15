export default function TrustBar() {
  const items = [
    { title: 'FREE SHIPPING', sub: 'On Orders $150+' },
    { title: '100% AUTHENTIC', sub: 'Genuine Premium Brands.' },
    { title: 'WAREHOUSE PRICES', sub: 'Honest Prices. Real Savings.' },
    { title: 'TRUSTED SINCE 2002', sub: 'Your Trusted Online Wig Store.' },
  ];
  return (
    <div className="bg-plum-900 text-[#fdf8f0]">
      <div className="max-w-7xl mx-auto px-4 py-2.5 grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
        {items.map((it) => (
          <div key={it.title}>
            <p className="text-[11px] font-bold tracking-widest uppercase">{it.title}</p>
            <p className="text-[10px] text-plum-300 mt-0.5">{it.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
