import cases from './cenarios-ficticios.json';
export const metadata = {title:'Estudo de caso | Rastreador Cívico Belém'};

export default function Study() {
  return <main className="shell">
    <header className="topbar"><a className="brand" href="/">Rastreador Cívico · Belém</a></header>
    <h1>Status atual das ocorrências</h1>
    <p>Dois cenários fictícios para o estudo de caso.</p>
    <div className="cards">{cases.map(item=>{
      const current = item.historico[item.historico.length - 1].status;
      return <article className="panel" key={item.id}>
        <h2>{item.titulo}</h2>
        <p>Status atual · <strong>{current}</strong></p>
      </article>;
    })}</div>
  </main>;
}
