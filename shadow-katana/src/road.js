// Rivales del camino: 8 por temporada (capítulo), cada uno con su arma, adornos, estilo y frase.
// Se registran como luchadores normales (D.CHARS) para que el resto del juego los trate igual.
(function () {
  // w: arma · b: cuerpo base · d: adornos · st: estilo de pelea de la máquina
  D.ROAD = [
    // ---------- Temporada I · La luna quieta (el paso de la montaña) ----------
    [
      { id: 'osen', name: 'OSEN', w: 'tanto', b: 'crane', d: ['ponytail'], sc: 0.9, hp: 90, sp: 285, st: 'rush', spc: 'flurry', bulk: 0.85, accent: '#d8c48a', stepCost: 5,
        sub: { es: 'la mensajera', en: 'the courier' }, q: { es: 'Llevo cartas, no peleas. Pero por aquí no pasas.', en: 'I carry letters, not fights. But you will not pass.' } },
      { id: 'toku', name: 'TOKU', w: 'staff', b: 'master', d: ['beads'], sc: 1.02, hp: 120, sp: 220, st: 'counter', spc: 'sweepspin', bulk: 1.0, parryWin: 0.22, accent: '#8a1520',
        sub: { es: 'el monje del paso', en: 'the pass monk' }, q: { es: 'El bastón no corta. Solo te enseña a caer.', en: 'The staff does not cut. It only teaches you to fall.' } },
      { id: 'genji', name: 'GENJI', w: 'katana', b: 'hood', d: ['kasa'], sc: 1.0, hp: 125, sp: 245, st: 'balanced', spc: 'lunge', bulk: 1.0, scarf: '#8a7a5a',
        sub: { es: 'el ronin errante', en: 'the wandering ronin' }, q: { es: 'No sirvo a nadie. Hoy tampoco te dejaré servirte de este paso.', en: 'I serve no one. Today you will not make use of this pass either.' } },
      { id: 'bunta', name: 'BUNTA', w: 'axe', b: 'hood', d: ['headband'], sc: 1.14, hp: 150, sp: 185, st: 'berserk', spc: 'crush', bulk: 1.3, defense: 0.9, accent: '#c96b2a', scarf: '#5a3a22',
        sub: { es: 'el leñador', en: 'the woodcutter' }, q: { es: 'Corto pinos más gruesos que tú antes del desayuno.', en: 'I fell pines thicker than you before breakfast.' } },
      { id: 'haku', name: 'HAKU', w: 'sickle', b: 'crane', d: ['cloth'], sc: 0.98, hp: 120, sp: 255, st: 'zoner', spc: 'chain', bulk: 1.0, accent: '#e8e2d4',
        sub: { es: 'el cazador blanco', en: 'the white hunter' }, q: { es: 'Mi cadena llega antes que tus pies.', en: 'My chain arrives before your feet do.' } },
      { id: 'yuri', name: 'YURI', w: 'naginata', b: 'spear', d: ['kabuto'], sc: 1.04, hp: 128, sp: 210, st: 'defensive', spc: 'sweepspin', bulk: 1.0, armor: true, accent: '#c4242f',
        sub: { es: 'la centinela', en: 'the sentinel' }, q: { es: 'Veinte años mirando este camino. Nadie lo cruzó sin mi permiso.', en: 'Twenty years watching this road. No one crossed it without my leave.' } },
      { id: 'kenji', name: 'KENJI', w: 'nodachi', b: 'master', d: ['topknot', 'bandage'], sc: 1.08, hp: 150, sp: 205, st: 'counter', spc: 'lunge', bulk: 1.05, scarf: '#3a4a5a',
        sub: { es: 'el de la hoja larga', en: 'the long blade' }, q: { es: 'Mi espada es más alta que mi hijo. Y más paciente.', en: 'My sword is taller than my son. And more patient.' } },
      { id: 'tsuru', name: 'TSURU', w: 'twin', b: 'fan', d: ['feather'], sc: 0.96, hp: 118, sp: 280, st: 'jumper', spc: 'whirl', bulk: 0.9, airJumps: 1, accent: '#efe4cc',
        sub: { es: 'la grulla de dos alas', en: 'the two-winged crane' }, q: { es: 'Dos alas, dos hojas. Elige cuál quieres ver venir.', en: 'Two wings, two blades. Choose which one you want to see coming.' } }
    ],
    // ---------- Temporada II · El atardecer rojo (el puerto entre brasas) ----------
    [
      { id: 'koharu', name: 'KOHARU', w: 'fan', b: 'master', d: ['headband', 'longhair'], sc: 0.9, hp: 100, sp: 290, st: 'trickster', spc: 'gale', bulk: 0.9, accent: '#e0603a',
        sub: { es: 'la del cascabel', en: 'the bell girl' }, q: { es: 'Si oyes el cascabel, ya es tarde.', en: 'If you hear the bell, it is already too late.' } },
      { id: 'jiro', name: 'JIRO', w: 'katana', b: 'master', d: ['oni'], sc: 1.0, hp: 130, sp: 240, st: 'berserk', spc: 'triple', bulk: 1.0, accent: '#c4242f', scarf: '#4a1010',
        sub: { es: 'el bandido oni', en: 'the oni bandit' }, q: { es: 'Esta máscara asusta más que mi espada. Por ahora.', en: 'This mask scares more than my sword. For now.' } },
      { id: 'nami', name: 'NAMI', w: 'naginata', b: 'crane', d: ['longhair'], sc: 1.0, hp: 135, sp: 225, st: 'zoner', spc: 'sweepspin', bulk: 1.0, accent: '#7a9aa8',
        sub: { es: 'la pescadora', en: 'the fisher' }, q: { es: 'El río me dio paciencia. A ti te dará frío.', en: 'The river gave me patience. It will give you cold.' } },
      { id: 'masa', name: 'MASA', w: 'nodachi', b: 'horns', d: ['bandage'], sc: 1.12, hp: 155, sp: 200, st: 'pressure', spc: 'crush', bulk: 1.25, armor: true, defense: 0.9, accent: '#8a8a8a', scarf: '#3a3a3a',
        sub: { es: 'el herrero', en: 'the smith' }, q: { es: 'Forjé cien espadas. Esta es la única que nunca vendí.', en: 'I forged a hundred swords. This is the only one I never sold.' } },
      { id: 'suzu', name: 'SUZU', w: 'twin', b: 'master', d: ['feather'], counterMul: 1.3, sc: 0.95, hp: 125, sp: 265, st: 'trickster', spc: 'whirl', bulk: 0.95, parryWin: 0.24, accent: '#e0603a',
        sub: { es: 'la tamborilera', en: 'the drummer' }, q: { es: 'Bailo al ritmo de tu miedo.', en: 'I dance to the rhythm of your fear.' } },
      { id: 'kenta', name: 'KENTA', w: 'spear', b: 'hood', d: ['kasa'], sc: 1.06, hp: 150, sp: 205, st: 'pressure', spc: 'lunge', bulk: 1.05, accent: '#5a7a9a', scarf: '#2a3a4a',
        sub: { es: 'el guardián del puerto', en: 'the harbor guard' }, q: { es: 'Ningún barco atraca sin que yo lo diga.', en: 'No ship docks unless I say so.' } },
      { id: 'raiden', name: 'RAIDEN', w: 'tanto', b: 'twin', d: ['cloth'], sc: 0.98, hp: 125, poise: 0, sp: 285, st: 'jumper', spc: 'flurry', bulk: 0.95, airJumps: 1, scarf: '#c4242f', accent: '#e0603a',
        sub: { es: 'el trueno rojo', en: 'the red thunder' }, q: { es: 'Primero el relámpago, después el trueno. Yo soy los dos.', en: 'First the lightning, then the thunder. I am both.' } },
      { id: 'ogin', name: 'OGIN', w: 'sickle', b: 'master', d: ['longhair', 'cloth'], sc: 1.0, hp: 145, sp: 245, st: 'counter', spc: 'chain', bulk: 1.0, drain: 0.15, accent: '#9a1a2a',
        sub: { es: 'la viuda del ocaso', en: 'the dusk widow' }, q: { es: 'El sol se va. Tú te irás con él.', en: 'The sun is leaving. You will leave with it.' } }
    ],
    // ---------- Temporada III · La tormenta (el puente colgante) ----------
    [
      { id: 'kaito', name: 'KAITO', w: 'staff', b: 'hood', d: ['kasa'], sc: 1.0, hp: 130, sp: 215, st: 'defensive', spc: 'sweepspin', bulk: 1.0, scarf: '#3a4a5a', accent: '#7a9aa8',
        sub: { es: 'el barquero', en: 'the ferryman' }, q: { es: 'Cobro una moneda por cruzar. A ti te cobro la espada.', en: 'I charge a coin to cross. From you I will take the sword.' } },
      { id: 'tsubaki', name: 'TSUBAKI', w: 'twin', b: 'crane', d: ['longhair'], sc: 0.96, hp: 130, sp: 285, st: 'rush', spc: 'whirl', bulk: 0.95, accent: '#c4242f',
        sub: { es: 'la lluvia roja', en: 'the red rain' }, q: { es: 'Cada gota es un corte. Hoy llueve fuerte.', en: 'Every drop is a cut. Today it rains hard.' } },
      { id: 'goro', name: 'GORO', w: 'axe', b: 'master', d: ['kabuto'], sc: 1.2, hp: 165, sp: 180, st: 'pressure', spc: 'quake', bulk: 1.35, armor: true, defense: 0.85, scarf: '#2a2a3a',
        sub: { es: 'el que no cae', en: 'the one who never falls' }, q: { es: 'Tres puentes se rompieron bajo mis pies. Yo no.', en: 'Three bridges broke beneath my feet. I did not.' } },
      { id: 'shin', name: 'SHIN', w: 'nodachi', b: 'twin', d: ['headband'], sc: 0.98, hp: 135, sp: 260, st: 'counter', spc: 'triple', bulk: 0.95, scarf: '#d8c48a', accent: '#d8c48a',
        sub: { es: 'el relámpago', en: 'the lightning' }, q: { es: 'Me verás después de que ya haya cortado.', en: 'You will see me after I have already cut.' } },
      { id: 'ayame', name: 'AYAME', w: 'spear', b: 'crane', d: ['feather'], sc: 0.98, hp: 130, sp: 240, st: 'zoner', spc: 'triple', bulk: 0.95, accent: '#7a5ab0',
        sub: { es: 'la del iris', en: 'the iris' }, q: { es: 'Mi lanza florece una sola vez por duelo.', en: 'My spear blooms only once per duel.' } },
      { id: 'ryu', name: 'RYU', w: 'katana', b: 'spear', d: ['kabuto', 'oni'], sc: 1.04, hp: 150, sp: 230, st: 'aggro', spc: 'triple', bulk: 1.05, armor: true, accent: '#3a9a80',
        sub: { es: 'el dragón del río', en: 'the river dragon' }, q: { es: 'El río ruge. Yo solo lo traduzco.', en: 'The river roars. I merely translate it.' } },
      { id: 'tomoe', name: 'TOMOE', w: 'naginata', b: 'master', d: ['longhair', 'headband'], sc: 1.02, hp: 150, sp: 225, st: 'balanced', spc: 'sweepspin', bulk: 1.0, accent: '#c4242f',
        sub: { es: 'la jinete sin caballo', en: 'the horseless rider' }, q: { es: 'Perdí el caballo en la tormenta. La naginata no.', en: 'I lost my horse to the storm. Not my naginata.' } },
      { id: 'kaminari', name: 'KAMINARI', w: 'sickle', b: 'mask', d: ['feather'], sc: 1.0, hp: 145, sp: 250, st: 'jumper', spc: 'chain', bulk: 1.0, shadowStep: true, accent: '#e8e2d4',
        sub: { es: 'el silencio antes del trueno', en: 'the silence before thunder' }, q: { es: 'Antes del trueno siempre hay un silencio. Ese soy yo.', en: 'Before thunder there is always silence. That is me.' } }
    ],
    // ---------- Temporada IV · La nieve callada (el monasterio de invierno) ----------
    [
      { id: 'fuyu', name: 'FUYU', w: 'staff', b: 'spear', d: ['cloth'], sc: 1.02, hp: 140, sp: 215, st: 'trickster', spc: 'sweepspin', bulk: 1.0, scarf: '#e8e2d4', accent: '#e8e2d4',
        sub: { es: 'el invierno', en: 'winter' }, q: { es: 'El invierno no tiene prisa. Tú sí.', en: 'Winter is in no hurry. You are.' } },
      { id: 'yuki', name: 'YUKI', w: 'tanto', b: 'fan', d: ['cloth', 'longhair'], sc: 0.92, hp: 115, sp: 290, st: 'trickster', spc: 'flurry', bulk: 0.9, mist: true, rollIF: 0.28, accent: '#bcd4ff',
        sub: { es: 'la sin huellas', en: 'the trackless' }, q: { es: 'Busca mis huellas en la nieve. No encontrarás ninguna.', en: 'Look for my tracks in the snow. You will find none.' } },
      { id: 'isamu', name: 'ISAMU', w: 'katana', b: 'crane', d: ['topknot', 'bandage'], sc: 1.08, hp: 155, sp: 210, st: 'berserk', spc: 'lunge', bulk: 1.1, scarf: '#6a2a2a',
        sub: { es: 'el valiente', en: 'the brave' }, q: { es: 'Me rompí tres costillas aprendiendo. Hoy te toca a ti.', en: 'I broke three ribs learning. Today it is your turn.' } },
      { id: 'kota', name: 'KOTA', w: 'sickle', b: 'twin', d: ['oni'], sc: 0.96, hp: 130, sp: 270, st: 'jumper', spc: 'triple', bulk: 0.95, stepCost: 5, accent: '#e8e2d4',
        sub: { es: 'el zorro blanco', en: 'the white fox' }, q: { es: 'El zorro no muerde. Solo espera a que tropieces.', en: 'The fox does not bite. It waits for you to stumble.' } },
      { id: 'mika', name: 'MIKA', w: 'fan', b: 'spear', d: ['feather'], sc: 0.98, hp: 140, sp: 250, st: 'counter', spc: 'gale', bulk: 0.95, parryWin: 0.26, parryPush: true, accent: '#7a9aa8',
        sub: { es: 'el eco', en: 'the echo' }, q: { es: 'Todo lo que lances volverá a ti.', en: 'Everything you throw will come back to you.' } },
      { id: 'sora', name: 'SORA', w: 'spear', b: 'master', d: ['kasa'], sc: 1.02, hp: 150, sp: 220, st: 'defensive', spc: 'lunge', bulk: 1.0, accent: '#bcd4ff',
        sub: { es: 'el cielo quieto', en: 'the still sky' }, q: { es: 'Miro el cielo antes de cada duelo. Nunca me ha mentido.', en: 'I look at the sky before every duel. It has never lied to me.' } },
      { id: 'hyo', name: 'HYO', w: 'axe', b: 'twin', d: ['oni', 'headband'], sc: 1.28, hp: 175, sp: 175, st: 'berserk', spc: 'quake', bulk: 1.4, defense: 0.85, scarf: '#4a3a2a', accent: '#c96b2a',
        sub: { es: 'el oso de la montaña', en: 'the mountain bear' }, q: { es: 'Dormí todo el invierno. Desperté con hambre.', en: 'I slept all winter. I woke up hungry.' } },
      { id: 'shizuka', name: 'SHIZUKA', w: 'twin', b: 'mask', d: ['longhair'], sc: 0.98, hp: 150, sp: 280, st: 'counter', spc: 'whirl', bulk: 0.95, drain: 0.1, airJumps: 1, accent: '#e8e2d4',
        sub: { es: 'la silenciosa', en: 'the silent one' }, q: { es: '(No dice nada. Solo inclina la cabeza.)', en: '(She says nothing. She only bows.)' } }
    ],
    // ---------- Temporada V · La niebla (el bosque de bambú) ----------
    [
      { id: 'hotaru', name: 'HOTARU', w: 'tanto', b: 'hood', d: ['feather'], sc: 0.9, hp: 125, sp: 295, st: 'jumper', spc: 'triple', bulk: 0.85, airJumps: 1, accent: '#d8e060', hair: 'short',
        sub: { es: 'la luciérnaga', en: 'the firefly' }, q: { es: 'Brillo un instante. Es suficiente.', en: 'I shine for an instant. It is enough.' } },
      { id: 'kaze', name: 'KAZE', w: 'twin', b: 'twin', d: ['cloth'], sc: 0.95, hp: 140, sp: 295, st: 'counter', spc: 'flurry', bulk: 0.9, mist: true, rollIF: 0.28, scarf: '#9aa39c', accent: '#9aa39c', hair: 'wild',
        sub: { es: 'el viento sin forma', en: 'the formless wind' }, q: { es: 'No puedes cortar el viento. Inténtalo igual.', en: 'You cannot cut the wind. Try anyway.' } },
      { id: 'take', name: 'TAKE', w: 'staff', b: 'crane', d: ['kasa'], sc: 1.02, hp: 155, sp: 220, st: 'defensive', spc: 'quake', bulk: 1.0, parryWin: 0.22, accent: '#5a7a4a',
        sub: { es: 'el bambú', en: 'the bamboo' }, q: { es: 'El bambú se dobla. Nunca se rompe.', en: 'Bamboo bends. It never breaks.' } },
      { id: 'nobu', name: 'NOBU', w: 'nodachi', b: 'hood', d: ['kasa', 'bandage'], sc: 1.06, hp: 160, sp: 215, st: 'pressure', spc: 'lunge', bulk: 1.1, scarf: '#3a3a2a',
        sub: { es: 'el sombrero roto', en: 'the broken hat' }, q: { es: 'Mi sombrero detuvo tres flechas. Mi espada, treinta hombres.', en: 'My hat stopped three arrows. My sword, thirty men.' } },
      { id: 'saki', name: 'SAKI', w: 'spear', b: 'twin', d: ['ponytail'], sc: 1.0, hp: 145, sp: 240, st: 'pressure', spc: 'sweepspin', bulk: 0.95, accent: '#c4242f', hair: 'tail',
        sub: { es: 'la punta', en: 'the point' }, q: { es: 'Solo necesito un punto. El tuyo.', en: 'I only need one point. Yours.' } },
      { id: 'oboro', name: 'OBORO', w: 'sickle', b: 'fan', d: ['longhair'], sc: 1.0, hp: 150, sp: 255, st: 'zoner', spc: 'gale', bulk: 1.0, mist: true, accent: '#d8d8d0',
        sub: { es: 'la bruma', en: 'the haze' }, q: { es: 'Me ves. Ya no. Ahora sí.', en: 'You see me. Now you do not. Now you do.' } },
      { id: 'gensai', name: 'GENSAI', w: 'katana', b: 'mask', d: ['bandage', 'beads'], sc: 1.0, hp: 165, sp: 225, st: 'counter', spc: 'triple', bulk: 1.0, parryWin: 0.3, counterMul: 1.4, accent: '#e8e2d4', hair: 'none',
        sub: { es: 'el maestro ciego', en: 'the blind master' }, q: { es: 'No necesito ojos para oír tu miedo.', en: 'I do not need eyes to hear your fear.' } },
      { id: 'kumo', name: 'KUMO', w: 'fan', b: 'fan', d: ['oni'], sc: 0.98, hp: 155, sp: 250, st: 'trickster', spc: 'whirl', bulk: 0.95, parryPush: true, accent: '#9a5ab0', hair: 'braid',
        sub: { es: 'la araña', en: 'the spider' }, q: { es: 'Tejí esta niebla durante años. Ya estás dentro.', en: 'I wove this mist for years. You are already inside.' } }
    ],
    // ---------- Temporada VI · El templo en llamas ----------
    [
      { id: 'enji', name: 'ENJI', w: 'nodachi', b: 'crane', d: ['headband'], sc: 1.06, hp: 155, sp: 220, st: 'aggro', spc: 'lunge', bulk: 1.05, accent: '#e0603a', scarf: '#8a2a12',
        sub: { es: 'la brasa', en: 'the ember' }, q: { es: 'Ardo despacio. Duro más que tú.', en: 'I burn slowly. I last longer than you.' } },
      { id: 'homura', name: 'HOMURA', w: 'twin', b: 'spear', d: ['ponytail'], sc: 0.96, hp: 122, sp: 290, st: 'jumper', spc: 'triple', bulk: 0.9, airJumps: 1, accent: '#e0603a', hair: 'tail',
        sub: { es: 'la llama', en: 'the flame' }, q: { es: 'Bailo donde todo arde.', en: 'I dance where everything burns.' } },
      { id: 'kuro', name: 'KURO', w: 'axe', b: 'mask', d: ['oni'], sc: 1.25, hp: 175, sp: 180, st: 'pressure', spc: 'lunge', bulk: 1.3, defense: 0.85, scarf: '#1a1a1a', accent: '#e0603a',
        sub: { es: 'el carbón', en: 'the coal' }, q: { es: 'Soy lo que queda cuando el fuego se apaga.', en: 'I am what remains when the fire dies.' } },
      { id: 'akane', name: 'AKANE', w: 'naginata', b: 'fan', d: ['longhair'], sc: 1.0, hp: 155, sp: 235, st: 'balanced', spc: 'triple', bulk: 1.0, drain: 0.12, accent: '#c4242f', hair: 'long',
        sub: { es: 'la carmesí', en: 'the crimson' }, q: { es: 'El rojo de mi hoja no es pintura.', en: 'The red on my blade is not paint.' } },
      { id: 'benzo', name: 'BENZO', w: 'staff', b: 'horns', d: ['beads', 'kabuto'], sc: 1.12, hp: 150, sp: 205, st: 'pressure', spc: 'crush', bulk: 1.15, accent: '#d8c48a', hair: 'none',
        sub: { es: 'el monje de guerra', en: 'the warrior monk' }, q: { es: 'Rezo antes de pelear. Por ti.', en: 'I pray before fighting. For you.' } },
      { id: 'ran', name: 'RAN', w: 'sickle', b: 'hood', d: ['feather', 'cloth'], sc: 0.98, hp: 150, sp: 265, st: 'trickster', spc: 'chain', bulk: 0.95, shadowStep: true, accent: '#b03050', hair: 'braid',
        sub: { es: 'la orquídea negra', en: 'the black orchid' }, q: { es: 'Florezco en las cenizas.', en: 'I bloom in the ashes.' } },
      { id: 'tatsumi', name: 'TATSUMI', w: 'spear', b: 'horns', d: ['kabuto'], sc: 1.08, hp: 170, sp: 215, st: 'counter', spc: 'sweepspin', bulk: 1.1, armor: true, parryWin: 0.24, accent: '#d8c48a', hair: 'short',
        sub: { es: 'el último guardián', en: 'the last guardian' }, q: { es: 'Cuido este templo desde antes de que ardiera.', en: 'I have guarded this temple since before it burned.' } },
      { id: 'shura', name: 'SHURA', w: 'katana', b: 'twin', d: ['kabuto', 'oni'], sc: 1.02, hp: 170, sp: 250, st: 'berserk', spc: 'whirl', bulk: 1.0, drain: 0.15, airJumps: 1, accent: '#c4242f', scarf: '#3a0a10', hair: 'wild',
        sub: { es: 'la furia', en: 'the fury' }, q: { es: 'No vine a ganar. Vine a que no salgas.', en: 'I did not come to win. I came so you would not leave.' } }
    ]
  ];
  // prueba de cada temporada (nivel 9): regla especial contra uno de sus rivales
  D.ROAD_TRIAL = [
    { rival: 'toku', mod: 'oneHit', es: 'Prueba: un solo corte', en: 'Trial: a single cut' },
    { rival: 'jiro', mod: 'fast', es: 'Prueba: todo va más rápido', en: 'Trial: everything is faster' },
    { rival: 'ayame', mod: 'noRoll', es: 'Prueba: prohibido rodar', en: 'Trial: no rolling' },
    { rival: 'yuki', mod: 'lowGrav', es: 'Prueba: gravedad de luna', en: 'Trial: moon gravity' },
    { rival: 'nobu', mod: 'master', es: 'Prueba: rival a su máximo', en: 'Trial: rival at full power' },
    { rival: 'homura', mod: 'oneHit', es: 'Prueba final: un solo corte', en: 'Final trial: a single cut' }
  ];

  // armas → juego de movimientos, largo de la hoja y arma a dibujar
  var WEAPON = {
    katana: { set: 'katana', blade: 100 },
    tanto: { set: 'twin', blade: 56 },
    twin: { set: 'twin', blade: 66, weapon: 'twin' },
    nodachi: { set: 'nodachi', blade: 138 },
    staff: { set: 'spear', blade: 118, weapon: 'staff', dmg: 0.85, spd: 0.92, range: 0.86 },
    naginata: { set: 'spear', blade: 140, weapon: 'naginata', dmg: 0.95 },
    spear: { set: 'spear', blade: 156, weapon: 'spear' },
    sickle: { set: 'crane', blade: 86, weapon: 'sickle', ranged: 175 },
    axe: { set: 'axe', blade: 118, weapon: 'axe', dmg: 0.78, spd: 0.92 },
    fan: { set: 'fan', blade: 54, weapon: 'fan' }
  };
  // pelo distinto para cada rival (si no se indica, se elige según el nombre y el adorno)
  function hashId(id) { var h = 7; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }
  function pickHair(r) {
    var d = r.d || [];
    if (d.indexOf('longhair') >= 0) return 'long';
    if (d.indexOf('ponytail') >= 0) return 'tail';
    if (d.indexOf('kabuto') >= 0 || d.indexOf('kasa') >= 0 || d.indexOf('beads') >= 0) return 'none';
    return ['short', 'tail', 'braid', 'wild', 'none', 'short'][hashId(r.id) % 6];
  }
  // especiales distintos: cada rival tiene su golpe firma (la máquina también lo usa como estocada)
  var SPECIAL = {
    flurry: { wind: 'windS', strike: 'dash', s: 0.16, a: 0.3, r: 0.3, dmg: 4, g: 4, range: 50, dash: 260, knock: 60, stun: 0.24, unblockable: true, multi: 6, glint: 'r' },
    whirl: { wind: 'windS', strike: 'dash', s: 0.2, a: 0.34, r: 0.32, dmg: 6, g: 6, range: 50, dash: 360, knock: 120, stun: 0.3, unblockable: true, spin: true, multi: 4, glint: 'r' },
    lunge: { wind: 'windS', strike: 'dash', s: 0.3, a: 0.16, r: 0.36, dmg: 20, g: 30, range: 56, dash: 430, knock: 300, stun: 0.45, unblockable: true, armor: true, glint: 'r' },
    crush: { wind: 'windH', strike: 'strikeH', s: 0.46, a: 0.1, r: 0.5, dmg: 22, g: 80, range: 128, lunge: 200, knock: 420, stun: 0.5, heavy: true, armor: true, glint: 'w' },
    sweepspin: { wind: 'windSweep', strike: 'strikeSweep', s: 0.36, a: 0.2, r: 0.36, dmg: 9, g: 0, range: 150, lunge: 180, knock: 200, stun: 0.4, low: true, unblockable: true, spin: true, multi: 2, glint: 'r' },
    chain: { wind: 'windL3', strike: 'strikeL3', s: 0.32, a: 0.14, r: 0.38, dmg: 12, g: 10, range: 70, ranged: 210, knock: 60, pull: true, stun: 0.42, glint: 'r' },
    gale: { wind: 'windH', strike: 'strikeL3', s: 0.3, a: 0.12, r: 0.38, dmg: 13, g: 40, range: 90, ranged: 245, knock: 400, stun: 0.42, glint: 'r' },
    quake: { wind: 'windH', strike: 'strikeH', s: 0.5, a: 0.12, r: 0.5, dmg: 20, g: 0, range: 70, ranged: 280, quake: true, knock: 260, stun: 0.48, low: true, unblockable: true, armor: true, glint: 'r' },
    triple: { wind: 'windS', strike: 'dash', s: 0.2, a: 0.24, r: 0.32, dmg: 8, g: 10, range: 50, dash: 330, knock: 160, stun: 0.32, unblockable: true, multi: 3, glint: 'r' }
  };
  D.registerRoad = function () {
    D.ROAD.forEach(function (season, si) {
      season.forEach(function (r, ri) {
        var wd = WEAPON[r.w] || WEAPON.katana, base = D.MOVESETS[wd.set];
        var lvl = si * 0.045 + ri * 0.012;
        var moves = D.makeMoves(base, { spd: (wd.spd || 1) * (1.06 - lvl * 0.5), dmg: (wd.dmg || 1) * (0.78 + lvl), range: wd.range || 1, ranged: wd.ranged, minS: Math.max(0.22, 0.27 - lvl * 0.12) });
        if (r.spc && SPECIAL[r.spc]) {
          var sp0 = Object.assign({}, SPECIAL[r.spc]); sp0.dmg *= 0.85 + lvl;
          moves.special = Object.assign({}, sp0, { cost: 100, special: true });
          moves.thrust = Object.assign({}, sp0, { s: Math.max(sp0.s * 1.35, Math.max(0.22, 0.27 - lvl * 0.12) * 1.15), dmg: sp0.dmg * 0.7 });
        }
        if (!moves.special && moves.thrust) moves.special = Object.assign({}, moves.thrust, { cost: 100, special: true });
        D.CHARS[r.id] = {
          id: r.id, name: r.name, sub: r.sub, quote: r.q, road: true, wkey: r.w, season: si, hp: r.hp, guard: Math.round(r.hp * 0.72), speed: r.sp,
          rollSpeed: r.sp > 260 ? 600 : r.sp < 200 ? 400 : 520, scale: r.sc, build: r.b, weapon: wd.weapon, blade: wd.blade, moves: moves,
          guardRegen: 14 + si, poise: r.poise !== undefined ? r.poise : (r.hp >= 140 ? 1 : 0), bulk: r.bulk, armor: r.armor, parryPush: r.parryPush, spc: r.spc, accent: r.accent || '#c4242f', scarf: r.scarf || '#3a1a1a', deco: r.d, style: r.st,
          hair: r.hair || pickHair(r), scarfLen: 8 + (hashId(r.id) % 7),
          stepCost: r.stepCost, parryWin: r.parryWin, defense: r.defense, airJumps: r.airJumps, mist: r.mist, drain: r.drain, shadowStep: r.shadowStep, counterMul: r.counterMul
        };
      });
    });
  };
  D.registerRoad();
})();
