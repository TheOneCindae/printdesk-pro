import net from "net";

const host = "bzbqxwjiopfwkfwvxuyq.supabase.co";

function checkPort(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(2000);
    socket.on("connect", () => {
      console.log(`Port ${port} is OPEN`);
      socket.destroy();
      resolve(true);
    });
    socket.on("timeout", () => {
      console.log(`Port ${port} timed out`);
      socket.destroy();
      resolve(false);
    });
    socket.on("error", (err) => {
      console.log(`Port ${port} is CLOSED: ${err.message}`);
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

async function run() {
  await checkPort(5432);
  await checkPort(6543);
  await checkPort(443);
}

run();
