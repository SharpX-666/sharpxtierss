require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
const config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
const dataPath = path.resolve(__dirname, process.env.BOT_DATA_PATH || "../sharpx-bot-v2/data.json");

app.use(express.static(path.join(__dirname, "public")));
app.get("/api/config", (_req, res) => {
  const clientId = process.env.DISCORD_CLIENT_ID || "";
  const invite = clientId
    ? `https://discord.com/oauth2/authorize?client_id=${encodeURIComponent(clientId)}&permissions=8&integration_type=0&scope=bot%20applications.commands`
    : config.discordInvite;
  res.json({...config, inviteUrl: invite});
});
app.get("/api/data", (_req, res) => {
  try {
    if (!fs.existsSync(dataPath)) return res.json({connected:false, guilds:[], tiers:{}, events:{}});
    const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
    const guildIds = new Set([...Object.keys(data.tiers||{}), ...Object.keys(data.events||{}), ...Object.keys(data.cfg||{})]);
    const guilds = [...guildIds].map(id => ({id, name: config.guilds?.find(g=>g.id===id)?.name || `Discord Server ${id.slice(-4)}`}));
    res.json({connected:true, guilds, tiers:data.tiers||{}, events:data.events||{}, eventWins:data.eventWins||{}, cfg:data.cfg||{}});
  } catch (e) {
    res.status(500).json({connected:false,error:"Could not read bot data",detail:e.message});
  }
});
app.get("*", (_req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT, ()=>console.log(`SHARPX website running on http://localhost:${PORT}`));