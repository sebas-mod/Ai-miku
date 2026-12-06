/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'

const pluginConfig = {
    name: "trackipv2",
    alias: ['traducirackipv2'],
    category: "tools",
    description: "trackipv2",
    usage: ".trackipv2",
    example: ".trackipv2",
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

  const axios = (__m => __m.default ?? __m)((await import('axios')))

  async function handler(m, {
      conn,
      text,
      usedPrefix,
      command
  }) {
      if (!text) {
          return m.reply(`📌 *Ejemplo de uso:*\n${usedPrefix + command} 103.217.224.106`);
      }

      const ipTarget = text.trim();
      const isIP = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ipTarget);
      if (!isIP) return m.reply('❌ *¡Formato de IP no válido!*');

      try {
          m.reply('⏳ *Obteniendo información...*');

          let ipData = await getIPData(ipTarget);

          const safe = (v) => v || '-';

          let mapLink = `https://www.openstreetmap.org/?mlat=${ipData.latitude}&mlon=${ipData.longitude}&zoom=12`;
          let mapThumbnail = `https://static-maps.yandex.ru/1.x/?ll=${ipData.longitude},${ipData.latitude}&size=450,450&z=12&l=map&pt=${ipData.longitude},${ipData.latitude},pm2rdl`;

          let formattedData = `
  🔍 *\`INFORMASI IP: ${ipTarget}\`*

  📟 *IP Dirección: ${safe(ipData.ip)}*
  📞 *Estado: ${ipData.success ? 'Correcto' : 'Fallido'}*
  📡 *Tipo IP: ${safe(ipData.type)}*
  📖 *Continente: ${safe(ipData.continent)} ${safe(ipData.continent_code)}*
  📀 *País: ${safe(ipData.country)} ${safe(ipData.country_code)}*
  📂 *Región: ${safe(ipData.region)} ${safe(ipData.region_code)}*
  📌 *Ciudad: ${safe(ipData.city)}*

  📍 *Coordenadas*
  • Latitud: ${safe(ipData.latitude)}
  • Longitud: ${safe(ipData.longitude)}

  📬 *Unión Europea: ${ipData.is_eu ? 'Sí' : 'No'}*
  📎 *Código Postal: ${safe(ipData.postal)}*
  ☎️ *Código de llamada: +${safe(ipData.calling_code)}*
  🏷️ *Ciudad Capital: ${safe(ipData.capital)}*

  🧮 *\`Conexión\`*
  💡 ASN: ${safe(ipData.connection?.asn)}
  🖥️ Organización: ${safe(ipData.connection?.org)}
  📡 ISP: ${safe(ipData.connection?.isp)}
  💻 Dominios: ${safe(ipData.connection?.domain)}

  ⏰ *\`Zona horaria\`*
  ⌨️ ID: ${safe(ipData.timezone?.id)}
  📅 Hora: ${safe(ipData.timezone?.current_time)}

  📖 *Mapa:* ${mapLink}
  `.trim();

          if (ipData.latitude && ipData.longitude) {
              await conn.sendMessage(m.chat, {
                  location: {
                      degreesLatitude: ipData.latitude,
                      degreesLongitude: ipData.longitude
                  }
              }).catch(() => {});
          }

          await conn.sendMessage(m.chat, {
              text: formattedData
          });

          if (ipData.flag?.img) {
              await conn.sendMessage(m.chat, {
                  image: {
                      url: ipData.flag.img
                  },
                  caption: `🏳️ ${safe(ipData.country)}`
              }).catch(() => {});
          }
      } catch (err) {
          console.error(err);
          m.reply(`❌ *Error:* ${err.message}`);
      }
  };

  async function getIPData(ip) {
      try {
          const res = await axios.get(`https://ipwho.is/${ip}`, {
              timeout: 8000
          });

          if (res.data.success) return res.data;
          throw new Error('ipwho falló');
      } catch {
          const res2 = await axios.get(`http://ip-api.com/json/${ip}`, {
              timeout: 8000
          });

          if (res2.data.status !== 'success') {
              throw new Error('Fallaron todas las APIs');
          }

          return {
              ip: res2.data.query,
              success: true,
              type: 'ipv4',
              continent: res2.data.continent,
              continent_code: '',
              country: res2.data.country,
              country_code: res2.data.countryCode,
              flag: {
                  img: `https://flagcdn.com/w320/${res2.data.countryCode.toLowerCase()}.png`
              },
              region: res2.data.regionName,
              region_code: res2.data.region,
              city: res2.data.city,
              latitude: res2.data.lat,
              longitude: res2.data.lon,
              is_eu: false,
              postal: res2.data.zip,
              calling_code: '',
              capital: '',
              borders: '',
              connection: {
                  asn: '',
                  org: res2.data.org,
                  isp: res2.data.isp,
                  domain: ''
              },
              timezone: {
                  id: res2.data.timezone,
                  current_time: ''
              }
          };
      }
  }

export { pluginConfig as config, handler }
