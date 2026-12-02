// ==UserScript==
// @name         Geekie One - Modo Estudo (cópia + aula em segundo plano)
// @namespace    http://tampermonkey.net
// @version      2.0
// @description  Reativa copiar/colar/selecionar e mantém aulas em vídeo tocando em segundo plano. Fica inativo em páginas de avaliação.
// @match        *://*.geekie.com.br/*
// @match        *://*.geekieone.com.br/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(function () {
  'use strict';

  /* ---------- Configuração (menu do Tampermonkey) ---------- */
  const DEFAULTS = { clipboard: true, background: true };
  const cfg = {
    clipboard: GM_getValue('clipboard', DEFAULTS.clipboard),
    background: GM_getValue('background', DEFAULTS.background),
  };

  const labels = {
    clipboard: 'Copiar/colar/selecionar',
    background: 'Aula em segundo plano',
  };
  Object.keys(labels).forEach((key) => {
    GM_registerMenuCommand(
      `${cfg[key] ? '✅' : '⬜'} ${labels[key]} (clique para alternar)`,
      () => {
        GM_setValue(key, !cfg[key]);
        location.reload();
      }
    );
  });

  /* ---------- Código injetado no contexto da página ---------- */
  function pageMain(config) {
    // Páginas de avaliação: o script não faz nada aqui, de propósito.
    // Os padrões são estimativas; ajuste se a plataforma usar outros caminhos.
    const ASSESSMENT = /(prova|avalia[cç][aã]o|avaliativ|simulado|exame|exam|quiz|teste|test|assessment)/i;
    const isAssessment = () => ASSESSMENT.test(location.pathname + location.hash);

    const opts = { capture: true };

    // 1) Copiar / colar / recortar / selecionar / menu de contexto
    if (config.clipboard) {
      const unblock = ['copy', 'cut', 'paste', 'contextmenu', 'selectstart', 'dragstart'];
      unblock.forEach((type) =>
        window.addEventListener(
          type,
          (e) => {
            if (isAssessment()) return;
            // Impede que os handlers do site (registrados depois) cancelem a ação.
            e.stopImmediatePropagation();
          },
          opts
        )
      );

      const css = document.createElement('style');
      css.textContent =
        '*{-webkit-user-select:auto!important;user-select:auto!important;-webkit-touch-callout:default!important}';
      const addCss = () => {
        if (!css.isConnected) (document.head || document.documentElement).appendChild(css);
      };
      addCss();
      document.addEventListener('DOMContentLoaded', addCss);
    }

    // 2) Aula em segundo plano: o site não é avisado de que a aba saiu de foco,
    //    então o player não pausa. Só atua fora de páginas de avaliação.
    if (config.background) {
      ['visibilitychange', 'webkitvisibilitychange', 'blur', 'pagehide'].forEach((type) => {
        window.addEventListener(
          type,
          (e) => {
            if (isAssessment()) return;
            e.stopImmediatePropagation();
          },
          opts
        );
        document.addEventListener(
          type,
          (e) => {
            if (isAssessment()) return;
            e.stopImmediatePropagation();
          },
          opts
        );
      });

      // Propriedades de visibilidade só são alteradas fora de avaliações,
      // checando a URL a cada leitura (funciona com navegação SPA).
      const wrap = (obj, prop, fakeValue) => {
        const desc = Object.getOwnPropertyDescriptor(obj, prop);
        if (!desc || !desc.get) return;
        Object.defineProperty(obj, prop, {
          configurable: true,
          enumerable: desc.enumerable,
          get() {
            return isAssessment() ? desc.get.call(this) : fakeValue;
          },
        });
      };
      wrap(Document.prototype, 'hidden', false);
      wrap(Document.prototype, 'visibilityState', 'visible');
    }
  }

  const s = document.createElement('script');
  s.textContent = `(${pageMain.toString()})(${JSON.stringify(cfg)});`;
  (document.head || document.documentElement).appendChild(s);
  s.remove();
})();
