import test from 'node:test';
import assert from 'node:assert/strict';
import { Children, createElement, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { formatDuration, formatMetric, getSample, getSpecies, playableSpecies, species } from '../src/data/index.ts';
import { CompareView, TableView } from '../src/components/AnalysisViews.tsx';

type Node = ReactElement<Record<string, any>>;
function findAll(tree: ReactNode, predicate: (node: Node) => boolean): Node[] {
  if (!isValidElement(tree)) return [];
  const node=tree as Node;
  return [...(predicate(node)?[node]:[]),...Children.toArray(node.props.children).flatMap(child=>findAll(child,predicate))];
}
function button(tree: Node, text: string): Node {
  const found=findAll(tree,node=>node.type==='button'&&Children.toArray(node.props.children).some(child=>typeof child==='string'&&child.trim()===text))[0];
  assert.ok(found,`button ${text}`);return found;
}
function labelled(tree: Node, text: string): Node {
  const found=findAll(tree,node=>node.props['aria-label']===text)[0];assert.ok(found,`control ${text}`);return found;
}
function withSaved(saved: Record<string, unknown>, run:()=>void) {
  const runtime=globalThis as unknown as {localStorage?:unknown};const previous=runtime.localStorage;
  runtime.localStorage={getItem:(key:string)=>key in saved?JSON.stringify(saved[key]):null};
  try{run();}finally{if(previous===undefined)delete runtime.localStorage;else runtime.localStorage=previous;}
}
function renderDriven(View: typeof TableView|typeof CompareView, steps: ((tree:Node)=>void)[]=[], inspect?:(tree:Node)=>void) {
  let phase=0;
  function Probe(){const tree=View({onSelect:()=>{},notify:()=>{}}) as Node;inspect?.(tree);if(phase<steps.length)steps[phase++](tree);return tree;}
  const html=renderToStaticMarkup(createElement(Probe));assert.equal(phase,steps.length,'all UI actions executed');return html;
}
function rowsOf(html:string){const table=html.match(/<table class="species-data-table">[\s\S]*?<\/table>/)?.[0]??'';return table.match(/<tr>[\s\S]*?<\/tr>/g)?.slice(1)??[];}
const oldSheetRows=()=>Object.fromEntries(species.map(item=>[item.id,{speciesId:item.id,source:'sheet',growth:87.5,state:'Frail',column:999}]));
function compareSelections(tree:Node){return findAll(tree,node=>typeof node.type==='function'&&node.type.name==='SelectionControls').map(node=>{const {id:_id,...selection}=node.props.value;return selection;});}
function comparisonCells(html:string,label:string) {
  const table=html.match(/<table class="comparison-table">[\s\S]*?<\/table>/)?.[0]??'';
  const rows=(table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)??[]).filter(row=>row.includes(`<span>${label}</span>`));
  assert.equal(rows.length,1,`${label} appears exactly once in the comparison`);
  return {row:rows[0],cells:rows[0].match(/<td\b[^>]*>[\s\S]*?<\/td>/g)??[]};
}
const maximumSprintCells=(html:string)=>comparisonCells(html,'Sprint time (100 stamina)');
const comparisonReadings=(html:string,label:string)=>comparisonCells(html,label).cells.map(cell=>cell.match(/<strong>([^<]+)<\/strong>/)?.[1]);
const sprintReadings=(html:string)=>comparisonReadings(html,'Sprint time (100 stamina)');

test('comparison keeps age, fresh blood loss and fractures separate in each slot',()=>{
  const slot = {speciesId:'baryonyx',growth:100,state:'Prime'};
  withSaved({'dino-lab-comparison-v1':{slots:[slot,{...slot,fractured:true,ageMinutes:256.75,bloodPercent:50}]}},()=>{
    const html=renderDriven(CompareView);
    assert.deepEqual(comparisonReadings(html,'Bite force'),['165','78.38']);
    assert.deepEqual(comparisonReadings(html,'Health pool'),['2,024 HP','1,821.6 HP']);
    assert.deepEqual(comparisonReadings(html,'HP lost to bleeding'),['0 HP','300.56 HP']);
  });
});

test('aging table covers the entire playable roster and sorts by the actual times',()=>{
  const html=renderDriven(TableView,[tree=>labelled(tree,'Statistics group').props.onChange({target:{value:'aging'}})]);
  const rows = rowsOf(html);
  assert.equal(rows.length,24);
  assert.match(rows[0], /Tyrannosaurus.*10h 39m 54s.*23h 6m 27s/);
  assert.match(rows.find(row=>row.includes('Baryonyx'))!,/1h 58m 30s.*2h 18m 15s.*4h 16m 45s/);
  assert.ok(rows.every(row=>!row.includes('—')));
});

test('Data table restores old saved rows against the full native growth curves',()=>{
  const saved=oldSheetRows();saved.hypsilophodon.growth=0;
  withSaved({'dino-lab-table-v1':saved},()=>{
    const html=renderDriven(TableView);
    assert.doesNotMatch(html,/Source 2|table source|table keyframe|Source \/ condition/);
    const rows=rowsOf(html);assert.equal(rows.length,24);
    assert.equal((html.match(/table condition"/g)??[]).length,24,'every playable row keeps a condition control');
    for(const id of ['allosaurus','carnotaurus','oviraptor','triceratops']){
      const specimen=getSpecies(id)!;const row=rows.find(row=>row.includes(specimen.name))!;const sample=getSample(specimen,87.5,'Frail')!;
      assert.ok(row.match(/table growth percentage"[^>]*value="([\d.]+)"/)?.[1]===String(sample.growth),'legacy growth maps to the nearest native percent');
      assert.ok(row.includes(`<strong>${formatMetric(sample.values.weight,'weight')}</strong>`),`${id} shows the native weight`);
      assert.ok(row.includes('<option selected="">Frail</option>'),'condition survives migration');
    }
    const native=rows.find(row=>row.includes('Hypsilophodon'))!;
    assert.equal(getSpecies('hypsilophodon')!.samples.length,202);
    assert.ok(native.includes('0.002') && !native.includes('Game files'), 'hatchling bite uses the current native curve');
    assert.ok(/table growth percentage"[^>]*value="0"/.test(native), 'native hatchling growth is selectable');
  });
});

test('Data table bulk controls, scatter and reset use native species records',()=>{
  withSaved({'dino-lab-table-v1':oldSheetRows()},()=>{
    const html=renderDriven(TableView,[
      tree=>button(tree,'Set visible rows').props.onClick(),
      tree=>{const bulk=findAll(tree,node=>node.props.className==='bulk-controls')[0];assert.ok(bulk);assert.equal(findAll(bulk,node=>node.type==='select').length,1,'bulk exposes condition only');labelled(tree,'Bulk growth percentage').props.onChange({target:{value:'50'}});},
      tree=>{const bulk=findAll(tree,node=>node.props.className==='bulk-controls')[0];const condition=findAll(bulk,node=>node.type==='select')[0];condition.props.onChange({target:{value:'Prime'}});},
      tree=>{const apply=findAll(tree,node=>node.type==='button'&&String(node.props.className).includes('btn-primary'))[0];apply.props.onClick();},
      tree=>button(tree,'Explore scatter plot').props.onClick(),
    ]);
    assert.doesNotMatch(html,/Data source|Source 2|Keep each source|table source|Scatter data source/);
    for(const row of rowsOf(html))assert.ok(row.includes('<option selected="">Prime</option>'));
    const allo=rowsOf(html).find(row=>row.includes('Allosaurus'))!;
    assert.ok(allo.includes(`<strong>${formatMetric(getSample('allosaurus',50,'Prime')!.values.weight,'weight')}</strong>`));
    assert.ok(html.includes('aria-label="Scatter condition"'),'scatter retains Prime/Frail');
    const reset=renderDriven(TableView,[tree=>button(tree,'Reset rows').props.onClick()]);
    assert.doesNotMatch(reset,/Source 2|table source/);
    const resetAllo=rowsOf(reset).find(row=>row.includes('Allosaurus'))!;
    assert.match(resetAllo,/table growth percentage"[^>]*value="75"/);
    assert.ok(resetAllo.includes(`<strong>${formatMetric(getSample('allosaurus',75,'Prime')!.values.weight,'weight')}</strong>`));
  });
});

test('comparison migrates legacy Source 2 slots, drops keyframe indices and preserves valid condition',()=>{
  withSaved({'dino-lab-comparison-v1':{slots:[
    {speciesId:'allosaurus',source:'sheet',growth:12.5,state:'Frail',column:6},
    {speciesId:'hypsilophodon',source:'sheet',growth:0,state:'Prime',column:3},
  ]}},()=>{
    let selections:any[]=[];
    const html=renderDriven(CompareView,[],tree=>{selections=compareSelections(tree);});
    assert.deepEqual(selections,[
      {speciesId:'allosaurus',growth:12,state:'Frail'},
      {speciesId:'hypsilophodon',growth:0,state:'Prime'},
    ]);
    assert.doesNotMatch(html,/Data source|data source|Source 2|exact keyframe/);
    assert.ok(html.includes('aria-label="Allosaurus condition"'));
    assert.ok(html.includes('aria-label="Hypsilophodon condition"'));
    assert.ok(html.includes('aria-label="Hypsilophodon growth" min="0"'));
    assert.ok(html.includes(`<strong>${formatMetric(getSample('allosaurus',12,'Frail')!.values.weight,'weight')}</strong>`));
    const header=html.match(/<thead>[\s\S]*?<\/thead>/)?.[0]??'';assert.ok(header.includes('Hypsilophodon'));
    assert.ok(html.includes('class="comparison-count muted" aria-live="polite">2 of 6</span>'),'legacy valid slots survive instead of resetting');
  });
});

test('comparison additions, growth edits and reset use only the native selection fields',()=>{
  withSaved({},()=>{
    let selections:any[]=[];
    const html=renderDriven(CompareView,[
      tree=>labelled(tree,'Species to add').props.onChange({target:{value:'hypsilophodon'}}),
      tree=>button(tree,'Add species').props.onClick(),
      tree=>{const controls=findAll(tree,node=>typeof node.type==='function'&&node.type.name==='SelectionControls');controls.at(-1)!.props.onChange({state:'Frail',growth:4});},
    ],tree=>{selections=compareSelections(tree);});
    assert.equal(selections.length,4);assert.ok(selections.every(row=>!('source' in row)&&!('column' in row)&&!('fractured' in row)));
    assert.deepEqual(selections.at(-1),{speciesId:'hypsilophodon',state:'Frail',growth:4});
    assert.doesNotMatch(html,/Data source|Source 2|exact keyframe/);
    const reset=renderDriven(CompareView,[tree=>button(tree,'Reset').props.onClick()],tree=>{selections=compareSelections(tree);});
    assert.equal(selections.length,3);assert.ok(selections.every(row=>!('source' in row)&&row.state==='Prime'&&row.growth===75));
    assert.doesNotMatch(reset,/Data source|Source 2|exact keyframe/);
  });
});

test('comparison shows native adult sprint time per 100 stamina and uses unrounded reference differences',()=>{
  withSaved({},()=>{
    const html=renderDriven(CompareView);
    assert.deepEqual(sprintReadings(html),['2m 17s','2m 34s','2m 23s']);
    const {row,cells}=maximumSprintCells(html);
    assert.ok(html.indexOf('<span>Sprint speed</span>')<html.indexOf(row),'duration follows the core sprint-speed statistic');
    assert.ok(cells[1].includes('class="comparison-delta">+12.3%<'),'native 100-unit times are compared before rounding');
    assert.ok(cells[2].includes('class="comparison-delta">+4.3%<'));
    const expanded=renderDriven(CompareView,[tree=>{
      labelled(tree,'Include survival & recovery').props.onChange({target:{checked:true}});
    }]);
    assert.deepEqual(sprintReadings(expanded),['2m 17s','2m 34s','2m 23s'],'opening survival metrics does not duplicate or replace the maximum sprint row');
  });
});

test('comparison restores boolean fractures per slot and scales the native bite table and curves',()=>{
  const allo = { speciesId:'allosaurus', source:'dashboard', column:7, growth:75, state:'Prime' };
  withSaved({'dino-lab-comparison-v1':{slots:[
    {...allo, fractured:true},
    {...allo, fractured:'true'},
    {...allo, speciesId:'hypsilophodon', source:'sheet', fractured:true},
  ]}},()=>{
    let savedSelections:any[]=[];
    const html=renderDriven(CompareView,[
      tree=>labelled(tree,'Comparison chart metric').props.onChange({target:{value:'bite'}}),
    ],tree=>{savedSelections=compareSelections(tree);});
    assert.deepEqual(comparisonReadings(html,'Bite force'),['60','120','1']);
    assert.match(html,/Bite force after a head fracture \(60/);
    const reversed=renderDriven(CompareView,[tree=>labelled(tree,'Fractured in comparison slot 1').props.onChange({target:{checked:false}})]);
    assert.deepEqual(comparisonReadings(reversed,'Bite force'),['120','120','1']);
    for(const selection of savedSelections) assert.deepEqual(Object.keys(selection).sort(),['growth','speciesId','state']);
  });
});

test('comparison growth and condition handlers recompute only their own specimen sprint duration',()=>{
  const frail=getSample('allosaurus',75,'Frail')!;
  const original=frail.values.staminaDrain;
  // A condition-specific fixture proves that the actual handler reads the
  // selected condition, even though current captured drain times often match.
  frail.values.staminaDrain=97.6;
  try{
    withSaved({'dino-lab-comparison-v1':{slots:[
      {speciesId:'allosaurus',source:'dashboard',growth:75,state:'Prime'},
      {speciesId:'allosaurus',source:'dashboard',growth:75,state:'Prime'},
      {speciesId:'carnotaurus',source:'dashboard',growth:75,state:'Prime'},
    ]}},()=>{
      const grown=renderDriven(CompareView,[tree=>{
        const controls=findAll(tree,node=>typeof node.type==='function'&&node.type.name==='SelectionControls');
        controls[0].props.onChange({growth:50});
      }]);
      assert.deepEqual(sprintReadings(grown),['—','2m 17s','2m 34s']);
      const changed=renderDriven(CompareView,[
        tree=>findAll(tree,node=>typeof node.type==='function'&&node.type.name==='SelectionControls')[0].props.onChange({growth:75,state:'Frail'}),
        tree=>findAll(tree,node=>typeof node.type==='function'&&node.type.name==='SelectionControls')[1].props.onChange({growth:25}),
      ]);
      assert.deepEqual(sprintReadings(changed),['1m 38s','—','2m 34s']);
      assert.ok(changed.includes('75% · Frail'));
      assert.ok(changed.includes('25% · Prime'));
    });
  }finally{frail.values.staminaDrain=original;}
});

test('only reference-adult samples have a native 100-stamina sprint time for all 24 species and both conditions',()=>{
  assert.equal(playableSpecies.length,24);
  for(const state of ['Prime','Frail'] as const)for(let start=0;start<playableSpecies.length;start+=6){
    const slots=playableSpecies.slice(start,start+6).map((specimen,index)=>({speciesId:specimen.id,source:'dashboard',growth:[0,50,75,100][(start+index)%4],state}));
    withSaved({'dino-lab-comparison-v1':{slots}},()=>{
      const html=renderDriven(CompareView);
      const expected=slots.map(slot=>{
        const sample=getSample(slot.speciesId,slot.growth,slot.state);
        return formatDuration(sample?.growth===75 ? sample.values.staminaDrain : null);
      });
      assert.deepEqual(sprintReadings(html),expected,`${state} group starting at ${start} matches the same model as Survival`);
    });
  }
});

test('hatchling and wildlife records display unavailable when sprint endurance is unverified',()=>{
  withSaved({'dino-lab-comparison-v1':{slots:[
    {speciesId:'hypsilophodon',source:'sheet',growth:0,state:'Prime'},
    {speciesId:'boar',source:'sheet',growth:25,state:'Frail'},
    {speciesId:'deer',source:'dashboard',growth:75,state:'Prime'},
    {speciesId:'goat',source:'dashboard',growth:75,state:'Prime'},
  ]}},()=>{
    const html=renderDriven(CompareView);
    assert.deepEqual(sprintReadings(html),['—','—','—','—']);
    assert.doesNotMatch(maximumSprintCells(html).row,/comparison-delta/,'an unknown reference cannot produce a percentage');
    assert.doesNotMatch(html,/Source 2/);
    assert.ok(html.includes('100% · Frail'),'wildlife uses its fixed native record');
  });
});

test('invalid sprint source durations remain unavailable instead of becoming zero or refill times',()=>{
  const sample=getSample('allosaurus',75,'Prime')!,original=sample.values.staminaDrain;
  try{
    for(const invalid of [null,0,-60,NaN,Infinity]){
      sample.values.staminaDrain=invalid;
      withSaved({'dino-lab-comparison-v1':{slots:[{speciesId:'allosaurus',source:'dashboard',growth:75,state:'Prime'}]}},()=>{
        assert.deepEqual(sprintReadings(renderDriven(CompareView)),['—'],`invalid source ${invalid} stays unknown`);
      });
    }
  }finally{sample.values.staminaDrain=original;}
});
