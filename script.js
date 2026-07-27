// script.js
// Estado da aplicação
let team = JSON.parse(localStorage.getItem('pokemonTeam')) || [];
let currentOffset = 0;
const limit = 20;
const maxTeamSize = 5;
let allPokemonList = []; // Lista completa de nomes para o autocomplete

// Type chart - fraquezas e resistências
const typeChart = {
  normal: { weak: ['fighting'], resist: [], immune: ['ghost'] },
  fire: {
    weak: ['water', 'ground', 'rock'],
    resist: ['fire', 'grass', 'ice', 'bug', 'steel', 'fairy'],
    immune: [],
  },
  water: {
    weak: ['electric', 'grass'],
    resist: ['fire', 'water', 'ice', 'steel'],
    immune: [],
  },
  electric: {
    weak: ['ground'],
    resist: ['electric', 'flying', 'steel'],
    immune: [],
  },
  grass: {
    weak: ['fire', 'ice', 'poison', 'flying', 'bug'],
    resist: ['water', 'electric', 'grass', 'ground'],
    immune: [],
  },
  ice: {
    weak: ['fire', 'fighting', 'rock', 'steel'],
    resist: ['ice'],
    immune: [],
  },
  fighting: {
    weak: ['flying', 'psychic', 'fairy'],
    resist: ['bug', 'rock', 'dark'],
    immune: [],
  },
  poison: {
    weak: ['ground', 'psychic'],
    resist: ['grass', 'fighting', 'poison', 'bug', 'fairy'],
    immune: [],
  },
  ground: {
    weak: ['water', 'grass', 'ice'],
    resist: ['poison', 'rock'],
    immune: ['electric'],
  },
  flying: {
    weak: ['electric', 'ice', 'rock'],
    resist: ['grass', 'fighting', 'bug'],
    immune: ['ground'],
  },
  psychic: {
    weak: ['bug', 'ghost', 'dark'],
    resist: ['fighting', 'psychic'],
    immune: [],
  },
  bug: {
    weak: ['fire', 'flying', 'rock'],
    resist: ['grass', 'fighting', 'ground'],
    immune: [],
  },
  rock: {
    weak: ['water', 'grass', 'fighting', 'ground', 'steel'],
    resist: ['normal', 'fire', 'poison', 'flying'],
    immune: [],
  },
  ghost: {
    weak: ['ghost', 'dark'],
    resist: ['poison', 'bug'],
    immune: ['normal', 'fighting'],
  },
  dragon: {
    weak: ['ice', 'dragon', 'fairy'],
    resist: ['fire', 'water', 'electric', 'grass'],
    immune: [],
  },
  dark: {
    weak: ['fighting', 'bug', 'fairy'],
    resist: ['ghost', 'dark'],
    immune: ['psychic'],
  },
  steel: {
    weak: ['fire', 'fighting', 'ground'],
    resist: [
      'normal',
      'grass',
      'ice',
      'flying',
      'psychic',
      'bug',
      'rock',
      'dragon',
      'steel',
      'fairy',
    ],
    immune: ['poison'],
  },
  fairy: {
    weak: ['poison', 'steel'],
    resist: ['fighting', 'bug', 'dark'],
    immune: ['dragon'],
  },
};

// Equipes competitivas sugeridas
const suggestedTeams = [
  {
    name: 'Equipe Dragão',
    description:
      'Foco em Pokémon Dragon type com alta velocidade e poder de ataque',
    pokemon: [
      'dragonite',
      'garchomp',
      'salamence',
      'hydreigon',
      'kommo-o',
      'dragapult',
    ],
  },
  {
    name: 'Equipe Steel',
    description:
      'Defesa máxima com tipos Steel e Fairy para cobertura defensiva',
    pokemon: [
      'metagross',
      'magnezone',
      'ferrothorn',
      'togekiss',
      'excadrill',
      'scizor',
    ],
  },
  {
    name: 'Equipe Rápida',
    description:
      'Pokémon ultra-rápidos para ataque surpresa e controle de campo',
    pokemon: [
      'ninjask',
      'electrode',
      'crobat',
      'weavile',
      'talonflame',
      'dragapult',
    ],
  },
];

// Elementos DOM
const pokedexGrid = document.getElementById('pokedex-grid');
const teamGrid = document.getElementById('team-grid');
const teamCountBadge = document.getElementById('team-count');
const emptyTeamMsg = document.getElementById('empty-team-msg');
const loadMoreBtn = document.getElementById('load-more-btn');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchSuggestions = document.getElementById('search-suggestions');
const carouselTeams = document.getElementById('carousel-teams');
const toastEl = document.getElementById('liveToast');
const toastMessage = document.getElementById('toast-message');
const toast = new bootstrap.Toast(toastEl);
const pokemonModal = new bootstrap.Modal(
  document.getElementById('pokemonModal')
);

// Inicialização
document.addEventListener('DOMContentLoaded', async () => {
  await loadAllPokemonNames();
  renderTeam();
  loadPokemonBatch();
  renderSuggestedTeams();
  setupAutocomplete();
});

// Carrega todos os nomes de uma vez para o autocomplete
async function loadAllPokemonNames() {
  try {
    const response = await fetch(
      `https://pokeapi.co/api/v2/pokemon?limit=1302`
    );
    const data = await response.json();
    allPokemonList = data.results;
    console.log(
      `Sistema de sugestões pronto: ${allPokemonList.length} Pokémon carregados.`
    );
  } catch (error) {
    console.error('Erro ao carregar lista de Pokémon para sugestões:', error);
  }
}

// Autocomplete
function setupAutocomplete() {
  let debounceTimer;

  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.toLowerCase().trim();

    if (query.length < 2) {
      searchSuggestions.classList.add('d-none');
      return;
    }

    debounceTimer = setTimeout(() => searchSuggestionsHandler(query), 300);
  });

  document.addEventListener('click', (e) => {
    if (
      !searchInput.contains(e.target) &&
      !searchSuggestions.contains(e.target)
    ) {
      searchSuggestions.classList.add('d-none');
    }
  });
}

async function searchSuggestionsHandler(query) {
  if (allPokemonList.length === 0) return;

  const filtered = allPokemonList
    .filter((p) => p.name.toLowerCase().includes(query))
    .slice(0, 6);

  if (filtered.length === 0) {
    searchSuggestions.classList.add('d-none');
    return;
  }

  try {
    const details = await Promise.all(
      filtered.map(async (p) => {
        const res = await fetch(p.url);
        return res.json();
      })
    );
    renderSuggestions(details);
  } catch (error) {
    console.error('Erro ao buscar detalhes das sugestões:', error);
  }
}

function renderSuggestions(pokemonList) {
  searchSuggestions.innerHTML = '';

  pokemonList.forEach((pokemon) => {
    const item = document.createElement('div');
    item.className = 'suggestion-item';
    item.innerHTML = `
            <img src="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}" alt="${pokemon.name}">
            <div>
                <div class="fw-bold text-capitalize">#${pokemon.id} ${pokemon.name}</div>
                <small class="text-secondary">${pokemon.types.map((t) => t.type.name).join(', ')}</small>
            </div>
        `;

    item.addEventListener('click', () => {
      searchInput.value = pokemon.name;
      searchSuggestions.classList.add('d-none');
      showPokemonDetails(pokemon);
    });

    searchSuggestions.appendChild(item);
  });

  searchSuggestions.classList.remove('d-none');
}

// Carrossel de Equipes
async function renderSuggestedTeams() {
  carouselTeams.innerHTML = '';

  for (let i = 0; i < suggestedTeams.length; i++) {
    const teamData = suggestedTeams[i];
    const pokemonDetails = await Promise.all(
      teamData.pokemon.map(async (name) => {
        try {
          const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}`);
          return res.json();
        } catch {
          return null;
        }
      })
    );

    const validPokemon = pokemonDetails.filter((p) => p !== null);

    const item = document.createElement('div');
    item.className = `carousel-item ${i === 0 ? 'active' : ''}`;
    item.innerHTML = `
            <div class="container">
                <div class="row justify-content-center">
                    <div class="col-md-10 col-lg-8">
                        <div class="team-card text-center">
                            <h4 class="text-danger fw-bold mb-2">${teamData.name}</h4>
                            <p class="text-secondary mb-4">${teamData.description}</p>
                            <div class="d-flex justify-content-center flex-wrap">
                                ${validPokemon
                                  .map(
                                    (p) => `
                                    <div class="team-pokemon" title="${p.name}">
                                        <img src="${p.sprites.other['official-artwork'].front_default}" alt="${p.name}">
                                        <div class="small text-capitalize mt-1">${p.name}</div>
                                    </div>
                                `
                                  )
                                  .join('')}
                            </div>
                            <button class="btn btn-outline-danger mt-3 btn-sm" onclick="useSuggestedTeam('${teamData.name}')">
                                <i class="bi bi-plus-circle me-1"></i>Usar como Base
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

    carouselTeams.appendChild(item);
  }
}

window.useSuggestedTeam = function (teamName) {
  showToast(
    `Equipe "${teamName}" carregada! Adicione os Pokémon individualmente.`
  );
  document.querySelector('a[href="#equipe"]').click();
};

// Carregar Pokémon na Pokédex
async function loadPokemonBatch() {
  loadMoreBtn.disabled = true;
  loadMoreBtn.innerHTML =
    '<span class="spinner-border spinner-border-sm me-2"></span>Carregando...';

  try {
    const response = await fetch(
      `https://pokeapi.co/api/v2/pokemon?limit=${limit}&offset=${currentOffset}`
    );
    const data = await response.json();

    const pokemonDetails = await Promise.all(
      data.results.map(async (pokemon) => {
        const res = await fetch(pokemon.url);
        return res.json();
      })
    );

    pokemonDetails.forEach((pokemon) =>
      createPokemonCard(pokemon, pokedexGrid)
    );
    currentOffset += limit;
  } catch (error) {
    showToast('Erro ao carregar Pokémon.', 'bg-warning text-dark');
  } finally {
    loadMoreBtn.disabled = false;
    loadMoreBtn.innerHTML =
      '<i class="bi bi-plus-circle me-2"></i>Carregar Mais';
  }
}

// Criar Card com informações detalhadas
function createPokemonCard(pokemon, container) {
  const card = document.createElement('div');
  card.className = 'col';

  const typeColors = {
    fire: 'bg-danger',
    water: 'bg-primary',
    grass: 'bg-success',
    electric: 'bg-warning text-dark',
    psychic: 'bg-info text-dark',
    ice: 'bg-light text-dark',
    dragon: 'bg-dark border border-danger',
    dark: 'bg-dark border border-secondary',
    fairy: 'bg-danger bg-opacity-50',
    normal: 'bg-secondary',
    fighting: 'bg-danger',
    flying: 'bg-info',
    poison: 'bg-success bg-opacity-75',
    ground: 'bg-warning',
    rock: 'bg-secondary',
    bug: 'bg-success',
    ghost: 'bg-dark',
    steel: 'bg-light text-dark',
  };

  const typesHtml = pokemon.types
    .map((t) => {
      const typeName = t.type.name;
      const bgClass = typeColors[typeName] || 'bg-secondary';
      return `<span class="badge ${bgClass} me-1">${typeName}</span>`;
    })
    .join('');

  const effectiveness = calculateTypeEffectiveness(pokemon.types);
  const topMoves = getTopMoves(pokemon.moves).slice(0, 3);

  const isInTeam = team.some((p) => p.name === pokemon.name);
  const btnClass = isInTeam ? 'btn-secondary disabled' : 'btn-danger';
  const btnText = isInTeam ? 'Na Equipe' : 'Adicionar';

  card.innerHTML = `
        <div class="card h-100">
            <div class="card-img-wrapper">
                <img src="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}" 
                     alt="${pokemon.name}" class="pokemon-img">
            </div>
            <div class="card-body">
                <h5 class="card-title fw-bold text-capitalize mb-2">
                    #${pokemon.id} ${pokemon.name}
                </h5>
                <div class="mb-2">${typesHtml}</div>
                
                <div class="mb-2">
                    <small class="text-danger"><i class="bi bi-arrow-down-circle me-1"></i>Fraquezas:</small>
                    <div class="type-effectiveness">
                        ${effectiveness.weak.map((t) => `<span class="effectiveness-item weakness">${t}</span>`).join('')}
                    </div>
                </div>
                
                <div class="mb-2">
                    <small class="text-success"><i class="bi bi-shield-check me-1"></i>Resistências:</small>
                    <div class="type-effectiveness">
                        ${effectiveness.resist
                          .slice(0, 4)
                          .map(
                            (t) =>
                              `<span class="effectiveness-item resistance">${t}</span>`
                          )
                          .join('')}
                        ${effectiveness.resist.length > 4 ? `<span class="effectiveness-item resistance">+${effectiveness.resist.length - 4}</span>` : ''}
                    </div>
                </div>
                
                ${
                  topMoves.length > 0
                    ? `
                <div class="mb-3">
                    <small class="text-warning"><i class="bi bi-lightning me-1"></i>Melhores Ataques:</small>
                    <div class="mt-1">
                        ${topMoves.map((move) => `<span class="badge bg-warning text-dark me-1 mb-1">${move}</span>`).join('')}
                    </div>
                </div>
                `
                    : ''
                }
                
                <div class="d-grid gap-2">
                    <button class="btn ${btnClass} btn-sm" onclick='showPokemonDetails(${JSON.stringify(pokemon).replace(/'/g, "\\'")})'>
                        <i class="bi bi-info-circle me-1"></i>Ver Detalhes
                    </button>
                    <button class="btn ${btnClass} add-to-team-btn" 
                            data-name="${pokemon.name}" 
                            data-id="${pokemon.id}"
                            data-img="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}"
                            data-types="${pokemon.types.map((t) => t.type.name).join(',')}"
                            ${isInTeam ? 'disabled' : ''}>
                        ${btnText}
                    </button>
                </div>
            </div>
        </div>
    `;

  container.appendChild(card);
}

function calculateTypeEffectiveness(types) {
  const weak = new Set();
  const resist = new Set();
  const immune = new Set();

  types.forEach((type) => {
    const chart = typeChart[type.type.name];
    if (chart) {
      chart.weak.forEach((w) => weak.add(w));
      chart.resist.forEach((r) => resist.add(r));
      chart.immune.forEach((i) => immune.add(i));
    }
  });

  immune.forEach((i) => weak.delete(i));

  weak.forEach((w) => {
    if (resist.has(w)) {
      weak.delete(w);
      resist.delete(w);
    }
  });

  return {
    weak: Array.from(weak),
    resist: Array.from(resist),
  };
}

function getTopMoves(moves) {
  const strongMoves = {
    fire: ['flamethrower', 'fire-blast', 'eruption'],
    water: ['hydro-pump', 'surf', 'water-spout'],
    grass: ['solar-beam', 'giga-drain', 'leaf-storm'],
    electric: ['thunder', 'thunderbolt', 'wild-charge'],
    ice: ['blizzard', 'ice-beam', 'freeze-dry'],
    fighting: ['close-combat', 'dynamic-punch', 'superpower'],
    psychic: ['psychic', 'psycho-boost', 'future-sight'],
    dark: ['dark-pulse', 'crunch', 'night-slash'],
    dragon: ['draco-meteor', 'dragon-pulse', 'outrage'],
    fairy: ['moonblast', 'dazzling-gleam', 'play-rough'],
    ghost: ['shadow-ball', 'shadow-claw', 'hex'],
    steel: ['flash-cannon', 'iron-head', 'meteor-mash'],
    rock: ['stone-edge', 'rock-slide', 'power-gem'],
    ground: ['earthquake', 'earth-power', 'drill-run'],
    flying: ['brave-bird', 'air-slash', 'hurricane'],
    bug: ['bug-buzz', 'x-scissor', 'megahorn'],
    poison: ['sludge-bomb', 'gunk-shot', 'poison-jab'],
    normal: ['hyper-beam', 'body-slam', 'return'],
  };

  const moveNames = moves.map((m) => m.move.name);
  const topMoves = [];

  Object.values(strongMoves)
    .flat()
    .forEach((move) => {
      if (moveNames.includes(move) && topMoves.length < 3) {
        topMoves.push(move.replace('-', ' '));
      }
    });

  return topMoves;
}

// =========================================
// NOVO: Modal de detalhes COM botão de adicionar à equipe
// =========================================
window.showPokemonDetails = function (pokemon) {
  const nameEl = document.getElementById('modal-pokemon-name');
  const contentEl = document.getElementById('modal-content');

  nameEl.textContent = `#${pokemon.id} ${pokemon.name}`;

  const effectiveness = calculateTypeEffectiveness(pokemon.types);
  const stats = pokemon.stats;
  const isInTeam = team.some((p) => p.name === pokemon.name);
  const btnClass = isInTeam ? 'btn-secondary disabled' : 'btn-danger';
  const btnText = isInTeam ? '✓ Na Equipe' : 'Adicionar à Equipe';
  const btnIcon = isInTeam ? 'bi-check-circle' : 'bi-plus-circle';

  const typesHtml = pokemon.types
    .map((t) => `<span class="badge bg-danger me-1">${t.type.name}</span>`)
    .join('');

  const topMoves = getTopMoves(pokemon.moves).slice(0, 3);
  const movesHtml =
    topMoves.length > 0
      ? `
        <div class="mb-3">
            <h6 class="text-warning"><i class="bi bi-lightning-charge me-1"></i>Melhores Ataques</h6>
            <div>
                ${topMoves.map((move) => `<span class="badge bg-warning text-dark me-1 mb-1">${move}</span>`).join('')}
            </div>
        </div>
    `
      : '';

  contentEl.innerHTML = `
        <div class="row">
            <div class="col-md-5 text-center mb-3">
                <div class="card-img-wrapper">
                    <img src="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}" 
                         alt="${pokemon.name}" class="pokemon-img">
                </div>
            </div>
            <div class="col-md-7">
                <div class="mb-3">
                    <h6 class="text-danger"><i class="bi bi-tag me-1"></i>Tipos</h6>
                    <div>${typesHtml}</div>
                </div>
                
                <div class="mb-3">
                    <h6 class="text-danger"><i class="bi bi-arrow-down-circle me-1"></i>Fraquezas</h6>
                    <div>${effectiveness.weak.map((w) => `<span class="badge bg-warning text-dark me-1">${w}</span>`).join('') || '<small class="text-muted">Nenhuma fraqueza crítica</small>'}</div>
                </div>
                
                <div class="mb-3">
                    <h6 class="text-success"><i class="bi bi-shield-check me-1"></i>Resistências</h6>
                    <div>${effectiveness.resist.map((r) => `<span class="badge bg-success me-1">${r}</span>`).join('') || '<small class="text-muted">Nenhuma resistência</small>'}</div>
                </div>

                ${movesHtml}
                
                <div class="mb-3">
                    <h6 class="text-warning"><i class="bi bi-graph-up me-1"></i>Stats Base</h6>
                    ${stats
                      .map(
                        (stat) => `
                        <div class="mb-2">
                            <div class="d-flex justify-content-between">
                                <small class="text-uppercase">${stat.stat.name.replace('-', ' ')}</small>
                                <small class="fw-bold">${stat.base_stat}</small>
                            </div>
                            <div class="stat-bar">
                                <div class="stat-fill" style="width: ${Math.min(stat.base_stat, 100)}%"></div>
                            </div>
                        </div>
                    `
                      )
                      .join('')}
                </div>

                <!-- BOTÃO DE ADICIONAR À EQUIPE -->
                <div class="d-grid mt-4">
                    <button class="btn ${btnClass} btn-lg fw-bold" 
                            id="modal-add-btn"
                            data-name="${pokemon.name}" 
                            data-id="${pokemon.id}"
                            data-img="${pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}"
                            data-types="${pokemon.types.map((t) => t.type.name).join(',')}"
                            ${isInTeam ? 'disabled' : ''}>
                        <i class="bi ${btnIcon} me-2"></i>${btnText}
                    </button>
                </div>
            </div>
        </div>
    `;

  // Adiciona o event listener no botão do modal
  const modalAddBtn = document.getElementById('modal-add-btn');
  modalAddBtn.addEventListener('click', () => {
    const { name, id, img, types } = modalAddBtn.dataset;
    addToTeam(name, id, img, types);

    // Atualiza o botão dentro do modal sem fechar
    modalAddBtn.className =
      'btn btn-secondary disabled btn-lg fw-bold btn-added';
    modalAddBtn.disabled = true;
    modalAddBtn.innerHTML =
      '<i class="bi bi-check-circle me-2"></i>✓ Na Equipe';

    setTimeout(() => {
      modalAddBtn.classList.remove('btn-added');
    }, 500);
  });

  pokemonModal.show();
};

// Equipe
function addToTeam(name, id, img, types) {
  if (team.length >= maxTeamSize) {
    showToast('Equipe cheia! Máximo 5 Pokémon.', 'bg-warning text-dark');
    return;
  }
  if (team.some((p) => p.name === name)) {
    showToast('Pokémon já está na equipe!', 'bg-warning text-dark');
    return;
  }

  team.push({ name, id, img, types: types.split(',') });
  saveTeam();
  renderTeam();
  showToast(`${name.toUpperCase()} adicionado!`);

  updateCardButton(name, true);
}

function removeFromTeam(name) {
  team = team.filter((p) => p.name !== name);
  saveTeam();
  renderTeam();
  showToast(`${name.toUpperCase()} removido!`);
  updateCardButton(name, false);
}

function updateCardButton(name, inTeam) {
  const btn = document.querySelector(
    `button[data-name="${name}"].add-to-team-btn`
  );
  if (btn) {
    if (inTeam) {
      btn.className = 'btn btn-secondary disabled btn-sm';
      btn.textContent = 'Na Equipe';
    } else {
      btn.className = 'btn btn-danger btn-sm add-to-team-btn';
      btn.textContent = 'Adicionar';
      btn.disabled = false;
    }
  }
}

function saveTeam() {
  localStorage.setItem('pokemonTeam', JSON.stringify(team));
}

function renderTeam() {
  teamGrid.innerHTML = '';
  teamCountBadge.textContent = `${team.length}/${maxTeamSize}`;

  if (team.length === 0) {
    emptyTeamMsg.style.display = 'block';
    return;
  }

  emptyTeamMsg.style.display = 'none';

  team.forEach((pokemon) => {
    const card = document.createElement('div');
    card.className = 'col';
    card.innerHTML = `
            <div class="card team-member-card h-100">
                <div class="card-img-wrapper">
                    <img src="${pokemon.img}" alt="${pokemon.name}">
                </div>
                <div class="card-body text-center">
                    <h6 class="card-title fw-bold text-capitalize">#${pokemon.id} ${pokemon.name}</h6>
                    <div class="mb-2">
                        ${pokemon.types.map((t) => `<span class="badge bg-danger me-1">${t}</span>`).join('')}
                    </div>
                    <button class="btn btn-outline-light btn-sm w-100" onclick="removeFromTeam('${pokemon.name}')">
                        <i class="bi bi-trash me-1"></i>Remover
                    </button>
                </div>
            </div>
        `;
    teamGrid.appendChild(card);
  });
}

// Utilitários
function showToast(message, bgClass = 'bg-danger') {
  toastMessage.textContent = message;
  toastEl.className = `toast align-items-center text-white border-0 shadow-lg ${bgClass}`;
  toast.show();
}

// Event Listeners
loadMoreBtn.addEventListener('click', loadPokemonBatch);

searchBtn.addEventListener('click', () => {
  const query = searchInput.value.trim();
  if (query) fetchAndShowPokemon(query);
});

searchInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const query = searchInput.value.trim();
    if (query) fetchAndShowPokemon(query);
  }
});

async function fetchAndShowPokemon(query) {
  searchSuggestions.classList.add('d-none');
  pokedexGrid.innerHTML =
    '<div class="col-12"><div class="spinner-container"><div class="spinner-border text-danger"></div></div></div>';

  try {
    const response = await fetch(
      `https://pokeapi.co/api/v2/pokemon/${query.toLowerCase()}`
    );
    if (!response.ok) throw new Error('Não encontrado');
    const pokemon = await response.json();

    pokedexGrid.innerHTML = '';
    createPokemonCard(pokemon, pokedexGrid);
    showToast(`${pokemon.name.toUpperCase()} encontrado!`);
  } catch (error) {
    pokedexGrid.innerHTML = '';
    showToast('Pokémon não encontrado!', 'bg-warning text-dark');
  }
}

// Delegação de eventos
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('add-to-team-btn')) {
    const { name, id, img, types } = e.target.dataset;
    addToTeam(name, id, img, types);
  }
});

window.removeFromTeam = removeFromTeam;
