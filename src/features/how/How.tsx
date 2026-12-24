// A short, plain account of what in this demonstration is staged, and what each part would run on
// if it were built for real.
import { useEffect } from 'react';
import { TopBar } from '../../show/TopBar.tsx';
import './how.css';

interface Row {
  part: string;
  staged: string;
  real: string;
  link: { label: string; href: string };
}

const ROWS: Row[] = [
  {
    part: 'You',
    staged: 'One fixed member with a history, a role and a credit balance kept in this browser.',
    real: 'An AD4M agent: a self-certifying identifier and a signed key log shared by your own devices.',
    link: { label: 'AD4M agents', href: 'https://coasys.org/ad4m' },
  },
  {
    part: 'Your perspective',
    staged: 'A count of links that goes up when you act.',
    real: 'Your own graph of what you have, want and have agreed to, stored with you and readable by any app you allow.',
    link: { label: 'Perspectives', href: 'https://docs.ad4m.dev' },
  },
  {
    part: 'Pods and the cohort',
    staged: 'Eight named neighbors, twelve pods, 144 points on a field.',
    real: 'Neighbourhoods: shared perspectives that every member holds a copy of and syncs peer to peer.',
    link: { label: 'Holochain', href: 'https://www.holochain.org' },
  },
  {
    part: 'Have, Want, Agree',
    staged: 'Three signals with counters, and matches written into the script.',
    real: 'A pod’s social DNA: its own signal types and matching rules, stored in the neighbourhood as data. The vocabulary for offers and needs exists in ValueFlows.',
    link: { label: 'ValueFlows', href: 'https://www.valueflo.ws' },
  },
  {
    part: 'Intent to Evidence',
    staged: 'Six steps that light up on a timer.',
    real: 'An AD4M flow. Each step is a signed vote, a step can require a role, and the run ends in a receipt others can check.',
    link: { label: 'Flows', href: 'https://coasys.org/ad4m' },
  },
  {
    part: 'Community credits',
    staged: 'A number that grows when your pod co-signs.',
    real: 'Value minted only when a community validates co-signed evidence of work, which is the design of Coasys Synergy.',
    link: { label: 'Synergy', href: 'https://coasys.org/synergy' },
  },
  {
    part: 'Blue',
    staged: 'Prompts and matches chosen ahead of time for each Blueprint DNA role.',
    real: 'A language model that reads only what your perspective permits, proposes through the same flows as anyone else, and cannot act without your signature.',
    link: { label: 'AD4M for AI agents', href: 'https://coasys.org/ad4m' },
  },
  {
    part: 'The broadcast',
    staged:
      'Four looping studio cameras cut by a typed script, with captions in place of sound and a room written in advance.',
    real: 'A produced studio feed over WebRTC or HLS, live transcription, real chat in the neighbourhood, and Blue turning what is said into offers as it happens.',
    link: { label: 'WebRTC', href: 'https://webrtc.org' },
  },
];

export default function How() {
  useEffect(() => {
    document.title = 'How this is made · Blue Voice';
  }, []);

  return (
    <>
      <TopBar title="How this is made" />
      <div className="how">
        <p className="how-lede">
          Blue Voice is a demonstration. Nothing here talks to a server, and every person but you is written.
          It is designed for the ADAM Layer, so each staged part below has a real counterpart that already
          exists or is being built.
        </p>
        <table className="how-table">
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">In this demonstration</th>
              <th scope="col">In a real build</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.part}>
                <th scope="row">{row.part}</th>
                <td>{row.staged}</td>
                <td>
                  {row.real}{' '}
                  <a href={row.link.href} target="_blank" rel="noreferrer">
                    {row.link.label}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
