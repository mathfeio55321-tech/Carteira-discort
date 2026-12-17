const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const saldos = new Map();
const diarios = new Map();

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
        .setDescription("Quantidade de créditos")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(10000)
    ),

  new SlashCommandBuilder()
    .setName("sacar")
    .setDescription("Retirar créditos fictícios")
    .addIntegerOption(option =>
      option.setName("quantidade")
        .setDescription("Quantidade de créditos")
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
    const saldo = saldos.get(id) || 0;

    if (interaction.commandName === "saldo") {
      return interaction.editReply(
        `💳 Seu saldo: **${saldo} créditos fictícios**`
      );
    }

    if (interaction.commandName === "diario") {
      const agora = Date.now();
      const ultimo = diarios.get(id) || 0;

      if (agora - ultimo < 86400000) {
        return interaction.editReply(
          "⏳ Você já recebeu seus créditos diários!"
        );
      }

      saldos.set(id, saldo + 100);
      diarios.set(id, agora);

      return interaction.editReply(
        "🎁 Você recebeu **100 créditos fictícios**!"
      );
    }

    if (interaction.commandName === "depositar") {
      const quantidade = interaction.options.getInteger("quantidade");

      saldos.set(id, saldo + quantidade);

      return interaction.editReply(
        `✅ Foram adicionados **${quantidade} créditos fictícios**!`
      );
    }

    if (interaction.commandName === "sacar") {
      const quantidade = interaction.options.getInteger("quantidade");

      if (quantidade > saldo) {
        return interaction.editReply(
          "❌ Você não tem créditos suficientes!"
        );
      }

      saldos.set(id, saldo - quantidade);

      return interaction.editReply(
        `🏧 Você retirou **${quantidade} créditos fictícios**!`
      );
    }
  } catch (error) {
    console.error("Erro na interação:", error);
  }
});

client.login(process.env.DISCORD_TOKEN);
