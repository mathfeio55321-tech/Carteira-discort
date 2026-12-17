const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder
} = require("discord.js");

const fs = require("fs");

const ARQUIVO = "./dados.json";

function carregarDados() {
  try {
    return JSON.parse(fs.readFileSync(ARQUIVO, "utf8"));
  } catch {
    return { saldos: {}, diarios: {} };
  }
}

let dados = carregarDados();

function salvarDados() {
  fs.writeFileSync(ARQUIVO, JSON.stringify(dados, null, 2));
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const comandos = [
  new SlashCommandBuilder()
    .setName("saldo")
    .setDescription("Consultar seu saldo"),

  new SlashCommandBuilder()
    .setName("diario")
    .setDescription("Receber créditos diários"),

  new SlashCommandBuilder()
    .setName("depositar")
    .setDescription("Adicionar créditos fictícios")
    .addIntegerOption(option =>
      option.setName("quantidade")
        .setDescription("Quantidade")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(10000)
    ),

  new SlashCommandBuilder()
    .setName("sacar")
    .setDescription("Retirar créditos fictícios")
    .addIntegerOption(option =>
      option.setName("quantidade")
        .setDescription("Quantidade")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(10000)
    )
].map(c => c.toJSON());

client.once("ready", async () => {
  console.log(`Carteira ligada: ${client.user.tag}`);

  const rest = new REST({ version: "10" })
    .setToken(process.env.DISCORD_TOKEN);

  await rest.put(
    Routes.applicationCommands(client.user.id),
    { body: comandos }
  );

  console.log("Comandos registrados!");
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    await interaction.deferReply();

    const id = interaction.user.id;
    const saldo = Number(dados.saldos[id] || 0);

    if (interaction.commandName === "saldo") {
      return interaction.editReply(
        `💳 Seu saldo: **${saldo} créditos fictícios**`
      );
    }

    if (interaction.commandName === "diario") {
      const agora = Date.now();
      const ultimo = Number(dados.diarios[id] || 0);

      if (agora - ultimo < 86400000) {
        return interaction.editReply(
          "⏳ Você já recebeu seu diário hoje!"
        );
      }

      dados.saldos[id] = saldo + 100;
      dados.diarios[id] = agora;
      salvarDados();

      return interaction.editReply(
        "🎁 Você recebeu **100 créditos fictícios**!"
      );
    }

    if (interaction.commandName === "depositar") {
      const quantidade = interaction.options.getInteger("quantidade");

      dados.saldos[id] = saldo + quantidade;
      salvarDados();

      return interaction.editReply(
        `✅ Adicionados **${quantidade} créditos fictícios**!`
      );
    }

    if (interaction.commandName === "sacar") {
      const quantidade = interaction.options.getInteger("quantidade");

      if (quantidade > saldo) {
        return interaction.editReply(
          "❌ Você não tem créditos suficientes!"
        );
      }

      dados.saldos[id] = saldo - quantidade;
      salvarDados();

      return interaction.editReply(
        `🏧 Retirados **${quantidade} créditos fictícios**!`
      );
    }

  } catch (error) {
    console.error("Erro na interação:", error);

    if (interaction.deferred) {
      await interaction.editReply(
        "Ocorreu um erro. Tente novamente."
      ).catch(() => {});
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
