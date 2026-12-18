const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
 SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require("discord.js");

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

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
    .addIntegerOption(o =>
      o.setName("quantidade")
        .setDescription("Quantidade")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(10000)
    ),

  new SlashCommandBuilder()
  .setName("sacar")
  .setDescription("Retirar créditos fictícios")
  .addIntegerOption(o =>
    o.setName("quantidade")
      .setDescription("Quantidade")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(10000)
  ),
  new SlashCommandBuilder()
  .setName("carteira")
  .setDescription("Abrir sua carteira"),
  new SlashCommandBuilder()
  .setName("transferir")
  .setDescription("Transferir créditos fictícios")
  .addUserOption(o =>
    o.setName("usuario")
      .setDescription("Quem vai receber")
      .setRequired(true)
  )
  .addIntegerOption(o =>
    o.setName("quantidade")
      .setDescription("Quantidade")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(10000)
  ),


].map(c => c.toJSON());

async function buscar(id) {
  const { data, error } = await supabase
    .from("carteira_bot")
    .select("*")
    .eq("usuario_id", id)
    .maybeSingle();

  if (error) throw error;

  return data || {
    usuario_id: id,
    saldo: 0,
    ultimo_diario: 0
  };
}

async function salvar(dados) {
  const { error } = await supabase
    .from("carteira_bot")
    .upsert(dados, { onConflict: "usuario_id" });

  if (error) throw error;
}

client.once("clientReady", async () => {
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
  if (interaction.isButton()) {
    if (interaction.customId !== "depositar") return;

    const modal = new ModalBuilder()
      .setCustomId("modal_depositar")
      .setTitle("Depositar créditos");

    const campo = new TextInputBuilder()
      .setCustomId("quantidade")
      .setLabel("Quantidade de créditos")
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setPlaceholder("Ex.: 100");

    modal.addComponents(
      new ActionRowBuilder().addComponents(campo)
    );

    await interaction.showModal(modal);
    return;
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId !== "modal_depositar") return;

    await interaction.deferReply({ ephemeral: true });

    const quantidade = Number(
      interaction.fields.getTextInputValue("quantidade")
    );

    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 10000) {
      return interaction.editReply("Informe um número entre 1 e 10000.");
    }

    try {
      const dados = await buscar(interaction.user.id);
      dados.saldo = Number(dados.saldo) + quantidade;
      await salvar(dados);

      return interaction.editReply(
        "✅ Adicionados " + quantidade +
        " créditos fictícios! Saldo: " + dados.saldo + "."
      );
    } catch (error) {
      console.error(error);
      return interaction.editReply("Erro ao atualizar sua carteira.");
    }
  }
});
    if (interaction.commandName === "diario") {
      const agora = Date.now();

      if (agora - Number(dados.ultimo_diario) < 86400000) {
        return interaction.editReply(
          "⏳ Você já recebeu seu diário hoje!"
        );
      }

      dados.saldo = saldo + 100;
      dados.ultimo_diario = agora;

      await salvar(dados);

      return interaction.editReply(
        "🎁 Você recebeu **100 créditos fictícios**!"
      );
    }
if (interaction.commandName === "carteira") {
  const botoes = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("depositar")
      .setLabel("Depositar")
      .setStyle(ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId("sacar")
      .setLabel("Sacar")
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId("transferir")
      .setLabel("Transferir")
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId("extrato")
      .setLabel("Extrato")
      .setStyle(ButtonStyle.Secondary)
  );

  return interaction.editReply({
    content: "💳 SUA CARTEIRA",
    components: [botoes]
  });
}
    const quantidade = interaction.options.getInteger("quantidade");

    if (interaction.commandName === "depositar") {
      dados.saldo = saldo + quantidade;
      await salvar(dados);

      return interaction.editReply(
        `✅ Adicionados **${quantidade} créditos fictícios**!`
      );
    }

    if (interaction.commandName === "sacar") {
      if (quantidade > saldo) {
        return interaction.editReply(
          "❌ Você não tem créditos suficientes!"
        );
      }

      dados.saldo = saldo - quantidade;
      await salvar(dados);

      return interaction.editReply(
        `🏧 Retirados **${quantidade} créditos fictícios**!`
      );
    }

  } catch (error) {
  console.error(error);

  if (interaction.deferred) {
    await interaction.editReply(
      "Ocorreu um erro. Tente novamente."
    ).catch(() => {});
  }
}
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isButton()) return;

  const botoes = {
    depositar: "Você escolheu depositar!",
    sacar: "Você escolheu sacar!",
    transferir: "Você escolheu transferir!",
    extrato: "Você escolheu consultar o extrato!"
  };

  const resposta = botoes[interaction.customId];

  if (resposta) {
    await interaction.reply({
      content: resposta,
      ephemeral: true
    });
  }
});
  
client.login(process.env.DISCORD_TOKEN);
