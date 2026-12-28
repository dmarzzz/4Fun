"use client"

import React, { useEffect, useState } from 'react';

// The about page's centre: a switch between two voices, plain (two paragraphs about him in his own terms) and poetic
// (the poem), then where to find him. Plain is what a visitor gets first; /about#poetic opens on the poem.
// The list of chains is his own; each links to the piece of that chain's design that carries his name or work.

const away = { target: "_blank", rel: "noopener noreferrer" };
const link = "underline underline-offset-4 decoration-1";

const CHAINS: { name: string; href?: string }[] = [
  { name: "Ethereum", href: "https://ethresear.ch/t/state-lock-auctions-towards-collaborative-block-building/18558" },
  { name: "the OP Stack", href: "https://github.com/ethereum-optimism/design-docs/blob/main/protocol/external-block-production.md" },
  { name: "Unichain", href: "https://web.archive.org/web/2025/https://docs.unichain.org/whitepaper.pdf" },
  { name: "Base", href: "https://github.com/flashbots/rollup-boost/blob/main/specs/flashblocks.md" },
  { name: "World Chain", href: "https://world.org/blog/announcements/priority-blockspace-launches-for-13-million-humans-on-world-chain-mainnet" },
  { name: "Monad" },
  { name: "pod", href: "https://hackmd.io/@dmarz/H12ZbejR3" },
];

type Voice = "plain" | "poetic";

const AboutParagraph = () => {
  const [voice, setVoice] = useState<Voice>("plain");

  useEffect(() => {
    const read = () => setVoice(window.location.hash === "#poetic" ? "poetic" : "plain");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const flip = () => {
    const next: Voice = voice === "plain" ? "poetic" : "plain";
    setVoice(next);
    window.history.replaceState(null, "", next === "poetic" ? "#poetic" : window.location.pathname + window.location.search);
  };

  return (
  <div className="about-paragraph-container">
    <button
      type="button"
      role="switch"
      aria-checked={voice === "poetic"}
      aria-label="plain or poetic"
      className={`about-switch is-${voice}`}
      onClick={flip}
    >
      <span className="about-switch-word about-switch-plain">plain</span>
      <span className="about-switch-track" aria-hidden="true">{voice === "plain" ? "[#--]" : "[--#]"}</span>
      <span className="about-switch-word about-switch-poetic">poetic</span>
    </button>
    {voice === "plain" ? (
    <div key="plain" className="about-voice">
    <p className="about-paragraph">
      Daniel Marzec is a technical research and product leader specializing in adversarial distributed systems,
      autonomous agent coordination and verifiable computation. He has helped design seven chains:{" "}
      {CHAINS.map((c, i) => (
        <React.Fragment key={c.name}>
          {i === CHAINS.length - 1 ? " and " : i > 0 ? ", " : ""}
          {c.href ? (
            <a className={link} href={c.href} {...away}>
              {c.name}
            </a>
          ) : (
            c.name
          )}
        </React.Fragment>
      ))}
      . He goes extremely deep on any topic, brings together experts to push boundaries, and guides teams to deliver
      outcomes. He brings empathy to product development and to building teams, and the people who work with him say
      he is generative and that he gets things done.
    </p>
    <p className="about-paragraph" style={{ paddingTop: 0 }}>
      His first goal was to help enable permissionless markets. Then he wanted to unlock intelligence at scale. Lastly
      he hopes to free our minds of these prison walls, or skulls, at least that&apos;s what they call it. He is a
      first-generation immigrant who wants to leave the world a better place than he found it. He is also a
      performance artist. The character he plays is a painter.
    </p>
    </div>
    ) : (
    <div key="poetic" className="about-voice">
    <p className="about-paragraph" style={{ color: "#F73A8F" }}>
        In fields where wire blossoms grow, behold the dawn of gears,
        Where machines hum, whispering in poets` ears.
        Oh, the great cybernetic tapestry woven with electric threads,
        At the intersections where machines and markets birth new Edens from the dead.
        The mad ones see not despair but awe in eyes that flicker screens.
        <br/>
        <br/>
        A metal cry of data streams,
        Through transistor veins flows our communal bloodstream.
Unwavering Optimist, with your chrome-plated heart and binary mind,
Threading steel and spirit, so this machine-man’s soul can bind,
As we navigate the digital surge, our collective dreams take flight,
uniting flesh and circuit in the dawn’s emerging light.
    </p>
    </div>
    )}
    <ul className="about-list">
      <li><a href="https://projects.dmarz.xyz"> &#x2B50; projects :) </a></li>
      <li><a href="https://x.com/DistributedMarz" {...away}> &#x2B50; x :) </a></li>
      <li><a href="https://github.com/dmarzzz" {...away}> &#x2B50; github :) </a></li>
      <li><a href="https://www.linkedin.com/in/danielmarzec/" {...away}> &#x2B50; linkedin :( </a></li>
      <li><a href="https://www.instagram.com/dan_marzec/" {...away}> &#x2B50; instagram :) </a></li>
    </ul>
  </div>
  );
};

export default AboutParagraph;
