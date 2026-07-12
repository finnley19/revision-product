import React from 'react';
var h = React.createElement;

export function Ico(props) {
  return h('svg', { width:props.size||14, height:props.size||14, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:2, strokeLinecap:'round', strokeLinejoin:'round' },
    h('path', { d: props.path }));
}

export var I = {
  chevR:'M9 18l6-6-6-6', chevD:'M6 9l6 6 6-6',
  menu:'M3 6h18M3 12h18M3 18h18', chevL:'M15 18l-6-6 6-6',
  flag:'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
  plus:'M12 5v14M5 12h14', trash:'M3 6h18M19 6l-1 14H6L5 6M9 6V4h6v2',
  check:'M20 6L9 17l-5-5', x:'M18 6L6 18M6 6l12 12',
  brain:'M9.5 2A2.5 2.5 0 007 4.5 2.5 2.5 0 004.5 7H4a2 2 0 00-2 2v6a2 2 0 002 2h.5A2.5 2.5 0 007 19.5 2.5 2.5 0 009.5 22h5a2.5 2.5 0 002.5-2.5 2.5 2.5 0 002.5-2.5H20a2 2 0 002-2V9a2 2 0 00-2-2h-.5A2.5 2.5 0 0017 4.5 2.5 2.5 0 0014.5 2z',
  review:'M1 4v6h6M23 20v-6h-6M20.49 9A9 9 0 005.64 5.64L1 10M23 14l-4.64 4.36A9 9 0 013.51 15',
  dl:'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
  ul:'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12',
  bold:'M6 4h8a4 4 0 010 8H6zM6 12h9a4 4 0 010 8H6z',
  italic:'M19 4h-9M14 20H5M15 4L9 20',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  numlist:'M9 6h11M9 12h11M9 18h11M4 6h1v4M3 16h1a1 1 0 011 1v1a1 1 0 01-1 1H3',
  img:'M21 19V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21',
  edit:'M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z'
};
