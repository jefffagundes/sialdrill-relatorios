import React, { useMemo, useRef, useState } from 'react';
import {
  Activity, Camera, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList,
  FileText, FolderOpen, ImagePlus, LayoutDashboard, MapPin, Plus, Search,
  Trash2, Upload, Download, HardHat, X, ZoomIn, ZoomOut, ListChecks
} from 'lucide-react';
import { identifySide, makeId } from './utils.js';
import { exportPdf, exportMappingPdf } from './pdf.js';

const blank = (street = '') => ({
  id: makeId(), address: street, number: '', gasCrossing: 'Paralelo',
  distance: '', side: '', photoData: '', photoName: '', reviewed: false
});

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [report, setReport] = useState({ street: '', date: new Date().toLocaleDateString('en-CA'), responsible: '', segment: '', service: 'Relatório fotográfico de ramais', notes: '', consortium: 'Perdizes' });
  const [consortia, setConsortia] = useState(['Perdizes', 'Cambuci']);
  const [newConsortium, setNewConsortium] = useState('');
  const [mapping, setMapping] = useState({ street: '', segment: '', consortium: 'Perdizes', date: new Date().toLocaleDateString('en-CA') });
  const [mappingPhotos, setMappingPhotos] = useState([]);
  const [properties, setProperties] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);
  const fileInput = useRef(null);
  const mappingInput = useRef(null);

  const photos = properties.filter(p => p.photoData).length;
  const reviewed = properties.filter(p => p.photoData && p.reviewed).length;
  const active = properties[activeIndex] || null;
  const filtered = useMemo(() => properties.filter(p => `${p.address} ${p.number} ${p.side}`.toLowerCase().includes(search.toLowerCase())), [properties, search]);
  const updateReport = (key, value) => setReport(old => ({ ...old, [key]: value }));
  const updateMapping = (key, value) => setMapping(old => ({ ...old, [key]: value }));
  const updateProperty = (id, key, value) => setProperties(old => old.map(p => {
    if (p.id !== id) return p;
    const next = { ...p, [key]: value };
    if (key === 'number') next.side = identifySide(value);
    return next;
  }));

  async function readImages(files) {
    const valid = Array.from(files || []).filter(f => f.type.startsWith('image/'));
    return Promise.all(valid.map(file => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, data: reader.result });
      reader.onerror = reject;
      reader.readAsDataURL(file);
    })));
  }

  async function importPhotos(event) {
    const input = event.target;
    if (!input.files?.length) return;
    setBusy(true);
    try {
      const loaded = await readImages(input.files);
      setProperties(old => {
        const next = [...old];
        loaded.forEach(photo => {
          const emptyIndex = next.findIndex(p => !p.photoData);
          if (emptyIndex >= 0) next[emptyIndex] = { ...next[emptyIndex], photoData: photo.data, photoName: photo.name };
          else next.push({ ...blank(report.street), photoData: photo.data, photoName: photo.name });
        });
        return next;
      });
      setActiveIndex(0);
      setShowReview(false);
      setPage('properties');
      setNotice(`${loaded.length} fotografia(s) importada(s). Confira cada imagem e preencha os dados do imóvel.`);
    } catch (error) {
      console.error(error);
      setNotice('Não foi possível carregar uma ou mais fotografias.');
    } finally { setBusy(false); input.value = ''; }
  }

  async function importMappingPhotos(event) {
    const input = event.target;
    try {
      const loaded = await readImages(input.files);
      setMappingPhotos(old => [...old, ...loaded]);
      setNotice(`${loaded.length} foto(s) adicionada(s) ao mapeamento.`);
    } catch { setNotice('Não foi possível carregar as fotos.'); }
    finally { input.value = ''; }
  }

  function addProperty() {
    const item = blank(report.street);
    setProperties(old => [...old, item]);
    setActiveIndex(properties.length);
    setShowReview(false);
    setPage('properties');
    setNotice('Novo imóvel adicionado. Associe uma fotografia e preencha os dados.');
  }

  function removeProperty(id) {
    const index = properties.findIndex(p => p.id === id);
    setProperties(old => old.filter(p => p.id !== id));
    setActiveIndex(current => Math.max(0, Math.min(current > index ? current - 1 : current, properties.length - 2)));
  }

  function markReviewed() {
    if (!active) return;
    updateProperty(active.id, 'reviewed', true);
    if (activeIndex < properties.length - 1) setActiveIndex(activeIndex + 1);
    else setNotice('Todas as fotografias chegaram ao fim da sequência. Confira os pendentes na revisão geral.');
  }

  async function generateReport() {
    if (!report.street.trim()) { setPage('report'); setNotice('Preencha o nome da rua antes de gerar o PDF.'); return; }
    if (!properties.length) { setNotice('Adicione pelo menos um imóvel ao relatório.'); return; }
    setBusy(true);
    try { await exportPdf(report, properties); setNotice('PDF do relatório gerado com sucesso.'); }
    catch (error) { console.error(error); setNotice('Não foi possível gerar o PDF. Verifique as imagens.'); }
    finally { setBusy(false); }
  }

  async function generateMapping() {
    if (!mapping.street.trim() || !mapping.segment.trim()) { setNotice('Preencha o nome da rua e o trecho.'); return; }
    if (!mappingPhotos.length) { setNotice('Adicione pelo menos uma foto para gerar o PDF.'); return; }
    setBusy(true);
    try { await exportMappingPdf(mapping, mappingPhotos); setNotice('PDF de mapeamento gerado com sucesso.'); }
    catch (error) { console.error(error); setNotice('Não foi possível gerar o PDF de mapeamento.'); }
    finally { setBusy(false); }
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brandmark"><HardHat /></div><div><b>Sialdrill</b><small>Relatórios de Ramais</small></div></div>
      <nav>{[
        ['dashboard', 'Painel', LayoutDashboard], ['report', 'Relatório de ramais', FileText],
        ['properties', 'Conferência de fotos', Camera], ['mapping', 'Mapeamento', MapPin], ['consortia', 'Gerenciar consórcios', HardHat]
      ].map(([id, label, Icon]) => <button key={id} className={page === id ? 'nav active' : 'nav'} onClick={() => setPage(id)}><Icon size={17} />{label}</button>)}</nav>
      <div className="user"><div className="avatar">SD</div><div><b>Equipe Sialdrill</b><small>Relatórios de campo</small></div></div>
    </aside>

    <main>
      <header className="topbar"><div><small className="eyebrow">OPERAÇÃO / SANEAMENTO</small><h1>{page === 'dashboard' ? 'Relatórios Sialdrill' : page === 'report' ? 'Dados do relatório de ramais' : page === 'properties' ? 'Conferência fotográfica' : page === 'mapping' ? 'Mapeamento' : 'Gerenciar consórcios'}</h1><p>Organize os registros de campo, confira as imagens e gere PDFs técnicos.</p></div><button className="btn primary" onClick={() => { setPage('report'); setNotice(''); }}><Plus size={16} /> Novo relatório</button></header>
      {notice && <div className="notice"><CheckCircle2 size={17} /><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Fechar aviso"><X size={15} /></button></div>}

      {page === 'dashboard' && <>
        <section className="stats">
          {[[FileText, 'Imóveis cadastrados', properties.length, 'blue'], [Camera, 'Fotos importadas', photos, 'purple'], [CheckCircle2, 'Fotos conferidas', reviewed, 'green'], [Activity, 'Pendentes de conferência', Math.max(0, photos - reviewed), 'amber']].map(([Icon, label, value, tone]) => <div className="stat" key={label}><div className={`staticon ${tone}`}><Icon /></div><div><small>{label}</small><b>{value}</b></div></div>)}
        </section>
        <section className="panel hero"><div><span className="pill">NOVA CENTRAL DE CONFERÊNCIA</span><h2>Analise cada fotografia e registre os dados do imóvel.</h2><p>Visualize a imagem ampliada, preencha os campos ao lado e avance para a próxima. Ao final, revise todos os registros e gere o PDF técnico.</p><div className="actions"><button className="btn primary" onClick={() => setPage('properties')}>Abrir conferência <ChevronRight size={16} /></button><button className="btn" onClick={() => fileInput.current?.click()}><Upload size={16} /> Importar fotografias</button><input ref={fileInput} className="hidden" type="file" accept="image/*" multiple onChange={importPhotos} /></div></div><FolderOpen size={82} className="heroicon" /></section>
        <section className="panel"><div className="panelhead"><div><h2>Andamento da conferência</h2><p>As imagens não conferidas continuam pendentes.</p></div><button className="btn" onClick={() => { setPage('properties'); setShowReview(true); }}>Revisar registros <ChevronRight size={15} /></button></div><div className="progress-track"><div style={{ width: `${photos ? reviewed / photos * 100 : 0}%` }} /></div><div className="progress-label"><b>{photos ? Math.round(reviewed / photos * 100) : 0}% concluído</b><span>{reviewed} de {photos} fotos conferidas</span></div></section>
      </>}

      {page === 'report' && <section className="panel formpanel"><div className="panelhead"><div><span className="eyebrow">DADOS GERAIS</span><h2>Informações da obra</h2><p>Esses dados aparecem no início do PDF.</p></div></div><div className="formgrid">
        <Field label="Consórcio *"><select value={report.consortium} onChange={e => updateReport('consortium', e.target.value)}>{consortia.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Nome da rua *"><input value={report.street} onChange={e => updateReport('street', e.target.value)} placeholder="Ex.: Rua das Mangabeiras" /></Field>
        <Field label="Data do levantamento *"><input type="date" value={report.date} onChange={e => updateReport('date', e.target.value)} /></Field>
        <Field label="Responsável pelo levantamento"><input value={report.responsible} onChange={e => updateReport('responsible', e.target.value)} placeholder="Nome do responsável" /></Field>
        <Field label="Trecho (opcional)"><input value={report.segment} onChange={e => updateReport('segment', e.target.value)} placeholder="Ex.: entre os números 600 e 800" /></Field>
        <Field label="Tipo de serviço"><select value={report.service} onChange={e => updateReport('service', e.target.value)}><option>Relatório fotográfico de ramais</option><option>Registro de fachada</option><option>Registro de execução</option><option>Vistoria de campo</option></select></Field>
        <Field label="Observações"><textarea rows="3" value={report.notes} onChange={e => updateReport('notes', e.target.value)} /></Field>
      </div><div className="formfooter"><button className="btn" onClick={() => setPage('dashboard')}>Voltar</button><button className="btn primary" onClick={() => setPage('properties')}>Continuar para conferência <ChevronRight size={16} /></button></div></section>}

      {page === 'properties' && <>
        <section className="panel review-toolbar"><div className="review-toolbar-left"><div><span className="eyebrow">CONFERÊNCIA INDIVIDUAL</span><h2>Fotografias e identificação dos imóveis</h2><p>Selecione uma imagem, confira a fachada e preencha os dados correspondentes.</p></div><div className="toolbar-actions"><input ref={fileInput} className="hidden" type="file" accept="image/*" multiple onChange={importPhotos} /><button className="btn" disabled={busy} onClick={() => fileInput.current?.click()}><Upload size={16} />{busy ? 'Importando…' : 'Importar fotos'}</button><button className="btn primary" onClick={addProperty}><Plus size={16} /> Adicionar imóvel</button></div></div>
          <div className="review-summary"><div><b>{photos}</b><span>Fotos</span></div><div><b className="success-text">{reviewed}</b><span>Conferidas</span></div><div><b className="warning-text">{photos - reviewed}</b><span>Pendentes</span></div><div className="review-progress"><div className="progress-track"><div style={{ width: `${photos ? reviewed / photos * 100 : 0}%` }} /></div><small>{photos ? Math.round(reviewed / photos * 100) : 0}% concluído</small></div></div>
        </section>

        {properties.length === 0 ? <section className="panel empty-state"><ImagePlus size={42} /><h2>Nenhuma fotografia importada</h2><p>Importe várias imagens para iniciar a conferência. Cada fotografia será apresentada individualmente, sem presumir a numeração dos imóveis.</p><button className="btn primary" onClick={() => fileInput.current?.click()}><Upload size={16} /> Selecionar fotografias</button></section> : <>
          {!showReview && active && <section className="workbench">
            <div className="caption-editor panel">
              <div className="caption-editor-head">
                <div><span className="eyebrow">LEGENDA DO IMÓVEL · EDIÇÃO DIRETA</span><h2>Edite os dados acima da fotografia</h2><p>As alterações são aplicadas ao cadastro e serão usadas na tabela e no PDF.</p></div>
                <span className={`status-pill ${active.reviewed ? 'done' : 'pending'}`}>{active.reviewed ? <><CheckCircle2 size={13} /> Conferida</> : 'Em edição'}</span>
              </div>
              <div className="caption-grid">
                <Field label="Endereço / Rua"><input value={active.address} onChange={e => updateProperty(active.id, 'address', e.target.value)} placeholder={report.street || 'Nome da rua'} /></Field>
                <Field label="Número do imóvel"><input className="number-input" inputMode="numeric" value={active.number} onChange={e => updateProperty(active.id, 'number', e.target.value)} placeholder="Número da fachada" /></Field>
                <Field label="Cruza rede de gás"><select value={active.gasCrossing} onChange={e => updateProperty(active.id, 'gasCrossing', e.target.value)}><option>Paralelo</option><option>Perpendicular</option><option>Não identificado</option><option>Não se aplica</option></select></Field>
                <Field label="Distância / Paralelismo"><input value={active.distance} onChange={e => updateProperty(active.id, 'distance', e.target.value)} placeholder="Ex.: 3 / 7,60 m" /></Field>
                <Field label="Lado da rua / Paridade"><select value={active.side || ''} onChange={e => updateProperty(active.id, 'side', e.target.value)}><option value="">Não identificado</option><option value="Par">Par</option><option value="Ímpar">Ímpar</option><option value="Verificar">Verificar</option></select></Field>
                <div className="parity-result"><span>Paridade pelo número digitado</span><b className={identifySide(active.number) === 'Par' ? 'even-text' : identifySide(active.number) === 'Ímpar' ? 'odd-text' : ''}>{active.number ? identifySide(active.number) : 'Aguardando número'}</b><small>O cálculo é uma referência; você pode ajustar o lado manualmente.</small></div>
              </div>
              <div className="caption-editor-foot">
                <span className="caption-feedback"><CheckCircle2 size={14} /> Alterações aplicadas ao relatório em edição</span>
                <div className="details-actions">
                  <button className="btn danger-outline" onClick={() => { if (window.confirm('Excluir este registro e sua fotografia?')) removeProperty(active.id); }}><Trash2 size={15} /> Excluir</button>
                  <button className="btn" onClick={() => setNotice('Legenda atualizada. Os dados atuais serão utilizados na geração do PDF.')}><CheckCircle2 size={15} /> Confirmar edição</button>
                  <button className="btn primary" onClick={markReviewed}><CheckCircle2 size={16} /> {active.reviewed ? 'Salvar e próxima' : 'Conferida — próxima'} <ChevronRight size={15} /></button>
                </div>
              </div>
            </div>
            <div className="photo-panel panel">
              <div className="photo-panel-head"><div><span className="eyebrow">FOTOGRAFIA {activeIndex + 1} DE {properties.length}</span><h2>{active.photoName || `Imagem ${activeIndex + 1}`}</h2></div><div className="zoom-actions"><button className="icon-btn" title="Diminuir imagem" onClick={() => setZoom(false)}><ZoomOut size={17} /></button><button className="icon-btn" title="Ampliar imagem" onClick={() => setZoom(true)}><ZoomIn size={17} /></button></div></div>
              <div className={`photo-stage ${zoom ? 'zoomed' : ''}`}>{active.photoData ? <img src={active.photoData} alt={active.photoName || 'Fotografia do imóvel'} /> : <div className="no-photo"><Camera size={38} /><span>Este registro ainda não possui foto</span><button className="btn" onClick={() => fileInput.current?.click()}>Associar fotografia</button></div>}</div>
              <div className="photo-panel-foot"><button className="btn" disabled={activeIndex === 0} onClick={() => { setActiveIndex(i => i - 1); setZoom(false); }}><ChevronLeft size={16} /> Anterior</button><div className="photo-dots">{properties.map((p, i) => <button key={p.id} title={`Foto ${i + 1}${p.reviewed ? ' — conferida' : ' — pendente'}`} className={`${i === activeIndex ? 'current' : ''} ${p.reviewed ? 'done' : ''}`} onClick={() => { setActiveIndex(i); setZoom(false); }} />)}</div><button className="btn" disabled={activeIndex >= properties.length - 1} onClick={() => { setActiveIndex(i => i + 1); setZoom(false); }}>Próxima <ChevronRight size={16} /></button></div>
            </div>
          </section>}

          {showReview && <section className="panel"><div className="panelhead"><div><span className="eyebrow">REVISÃO FINAL</span><h2>Todos os imóveis</h2><p>Confira os dados antes de gerar o PDF.</p></div><button className="btn" onClick={() => setShowReview(false)}>Voltar à conferência</button></div><div className="tabletools"><div className="search"><Search size={15} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar rua ou número" /></div><small>{filtered.length} registros · {reviewed} conferidos</small></div><div className="tablewrap"><table><thead><tr><th>Foto</th><th>Endereço</th><th>Número</th><th>Rede de gás</th><th>Distância / Paralelismo</th><th>Lado</th><th>Status</th><th>Ações</th></tr></thead><tbody>{filtered.map(p => <tr key={p.id}><td><button className="table-thumb" onClick={() => { setActiveIndex(properties.findIndex(x => x.id === p.id)); setShowReview(false); }}><img src={p.photoData || ''} alt="" /></button></td><td>{p.address || '—'}</td><td>{p.number || '—'}</td><td>{p.gasCrossing || '—'}</td><td>{p.distance || '—'}</td><td>{p.side || identifySide(p.number) || '—'}</td><td><span className={`status-pill ${p.reviewed ? 'done' : 'pending'}`}>{p.reviewed ? 'Conferida' : 'Pendente'}</span></td><td><button className="linkbutton" onClick={() => { setActiveIndex(properties.findIndex(x => x.id === p.id)); setShowReview(false); }}>Editar</button> <button className="linkbutton delete-link" onClick={() => removeProperty(p.id)}>Excluir</button></td></tr>)}</tbody></table></div></section>}

          <section className="panel export-panel"><div><h2>Relatório fotográfico</h2><p>O PDF mantém a tabela geral e uma fotografia grande por página, com legenda vinculada ao imóvel.</p>{photos > reviewed && <p className="warning-note">Atenção: ainda existem {photos - reviewed} fotografia(s) pendente(s) de conferência.</p>}</div><div className="export-actions"><button className="btn" onClick={() => setShowReview(true)}><ListChecks size={16} /> Revisar tabela completa</button><button className="btn primary" disabled={busy} onClick={generateReport}><Download size={16} />{busy ? 'Gerando…' : 'Gerar PDF'}</button></div></section>
        </>}
      </>}

      {page === 'mapping' && <>
        <section className="panel formpanel"><div className="panelhead"><div><span className="eyebrow">MAPEAMENTO</span><h2>Informações do trecho</h2><p>O nome da rua e o trecho aparecem no início do PDF. Cada foto terá uma página própria.</p></div></div><div className="formgrid"><Field label="Consórcio *"><select value={mapping.consortium} onChange={e => updateMapping('consortium', e.target.value)}>{consortia.map(c => <option key={c}>{c}</option>)}</select></Field><Field label="Nome da rua *"><input value={mapping.street} onChange={e => updateMapping('street', e.target.value)} placeholder="Nome da rua" /></Field><Field label="Trecho *"><input value={mapping.segment} onChange={e => updateMapping('segment', e.target.value)} placeholder="Ex.: do nº 100 ao nº 300" /></Field><Field label="Data"><input type="date" value={mapping.date} onChange={e => updateMapping('date', e.target.value)} /></Field></div><div className="formfooter"><input ref={mappingInput} className="hidden" type="file" accept="image/*" multiple onChange={importMappingPhotos} /><button className="btn" onClick={() => mappingInput.current?.click()}><Upload size={16} /> Adicionar fotos</button><button className="btn primary" disabled={busy} onClick={generateMapping}><Download size={16} />{busy ? 'Gerando…' : 'Gerar PDF de mapeamento'}</button></div></section>
        <section className="panel"><div className="panelhead"><div><h2>Fotos do trecho</h2><p>{mappingPhotos.length} foto(s) selecionada(s) · cada uma ocupará uma página do PDF.</p></div><button className="btn" onClick={() => setMappingPhotos([])} disabled={!mappingPhotos.length}><Trash2 size={16} /> Limpar fotos</button></div>{mappingPhotos.length === 0 ? <div className="empty"><ImagePlus size={34} /><h3>Nenhuma foto adicionada</h3><p>Selecione uma ou mais imagens do mapeamento.</p></div> : <div className="mapping-grid">{mappingPhotos.map((photo, i) => <article className="mapping-card" key={`${photo.name}-${i}`}><img src={photo.data} alt={photo.name} /><div><b>Foto {i + 1}</b><small>{photo.name}</small><button className="linkbutton" onClick={() => setMappingPhotos(old => old.filter((_, index) => index !== i))}>Remover foto</button></div></article>)}</div>}</section>
      </>}

      {page === 'consortia' && <section className="panel formpanel"><div className="panelhead"><div><span className="eyebrow">CONFIGURAÇÕES</span><h2>Gerenciar consórcios</h2><p>As opções cadastradas ficam disponíveis nas duas abas.</p></div></div><div className="formgrid"><Field label="Novo consórcio"><input value={newConsortium} onChange={e => setNewConsortium(e.target.value)} placeholder="Digite o nome do consórcio" /></Field><div className="field"><span>&nbsp;</span><button className="btn primary" onClick={() => { const name = newConsortium.trim(); if (name && !consortia.some(c => c.toLowerCase() === name.toLowerCase())) { setConsortia(old => [...old, name]); setNewConsortium(''); setNotice(`Consórcio ${name} adicionado.`); } else if (name) setNotice('Esse consórcio já existe.'); }}><Plus size={16} /> Adicionar consórcio</button></div></div><div className="consortium-list">{consortia.map(c => <div className="consortium-item" key={c}><span><HardHat size={17} />{c}</span><button className="linkbutton" disabled={consortia.length === 1} onClick={() => { if (window.confirm(`Excluir o consórcio ${c}?`)) { setConsortia(old => old.filter(x => x !== c)); if (report.consortium === c) updateReport('consortium', consortia.find(x => x !== c) || ''); if (mapping.consortium === c) updateMapping('consortium', consortia.find(x => x !== c) || ''); } }}><Trash2 size={15} /> Excluir</button></div>)}</div><p className="tablenote">Nesta versão, os dados permanecem na memória da página. Atualizar ou fechar o navegador pode apagar os registros.</p></section>}
      <footer>© Sialdrill · Central de conferência fotográfica <span>Esta versão ainda não possui banco de dados persistente.</span></footer>
    </main>
  </div>;
}

function Field({ label, children }) { return <label className="field"><span>{label}</span>{children}</label>; }
