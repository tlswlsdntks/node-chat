const SocketIO = require("socket.io");
const { removeRoom } = require("./services");

module.exports = (server, app, sessionMiddleware) => {
  const io = SocketIO(server, { path: "/socket.io" });

  // app.set('io', io)로 라우터에서 io 객체를 쓸 수 있게 저장해둡니다. req.app.get('io')로 접근 가능합니다.
  app.set("io", io);

  // Socket.IO에 네임스페이스를 부여하는 메서드입니다. Socket.IO는 기본적으로 / 네임스페이스에 접속하지만, of 메서드를 사용하면 다른 네임스페이스를 만들어 접속할 수 있습니다. 같은 네임스페이스끼리만 데이터를 전달합니다.
  // 현재 채팅방 생성 및 삭제에 관한 정보를 전달하는 /room과 채팅 메시지를 전달하는 /chat이라는 네임스페이스 두 개를 만들었습니다. 이렇게 네임스페이스를 구분하였으므로 지정된 네임스페이스에 연결한 클라이언트들에게만 데이터를 전달합니다.
  // 이 부분은 현재 네임스페이스 내에 존재하는 모든 '룸'의 정보를 담고 있습니다. 즉, 서버에 연결된 클라이언트들이 참여하고 있는 여러 방(룸)의 상태를 객체 형태로 보여줍니다.
  const room = io.of("/room");
  const chat = io.of("/chat");

  // room 네임스페이스에 이벤트 리스너를 붙여준 모습입니다. 네임스페이스마다 각각 이벤트 리스너를 붙일 수 있습니다.
  room.on("connection", (socket) => {
    console.log("room 네임스페이스에 접속");
    socket.on("disconnect", () => {
      console.log("room 네임스페이스 접속 해제");
    });
  });

  // chat.use 메서드에 미들웨어를 장착할 수 있습니다. 이 부분은 /chat 네임스페이스에 연결 시마다 실행됩니다. 세션 미들웨어에 요청 객체, 응답 객체, next 함수를 인자로 넣어주면 됩니다.
  // 세션 미들웨어와 Socket.IO를 연결했으므로 웹 소켓에서 세션을 사용할 수 있습니다.
  const wrap = (middleware) => (socket, next) => {
    middleware(socket.request, {}, next);
  };
  chat.use(wrap(sessionMiddleware));

  chat.on("connection", (socket) => {
    console.log("chat 네임스페이스에 접속");
    // 클라이언트가 특정 "join" 이벤트를 발생시킬 때, 서버가 해당 클라이언트를 특정 방(room)에 참여시키는 역할을 합니다.

    socket.on("join", (data) => {
      // Socket.IO에는 네임스페이스보다 더 세부적인 개념으로 방(room) 이라는 것이 있습니다. 같은 네임스페이스 안에서도 같은 방에 들어 있는 소켓끼리만 데이터를 주고받을 수 있습니다.
      // 특정 소켓(chat)이 특정 방(room)에 참여하도록 하는 기능을 합니다.
      console.log(data, socket.id);
      socket.join(data);

      // socket.to(방 아이디) 메서드로 특정 방에 데이터를 보낼 수 있습니다. 방에 참여할 때 방에 누군가가 입장했다는 시스템 메시지를 보냅니다.
      socket.to(data).emit("join", {
        // 특정 방(data)에 보내지는 데이터입니다.
        user: "system",
        chat: `${socket.request.session.color}님이 입장하셨습니다.`,
      });
    });

    socket.on("disconnect", async () => {
      console.log("chat 네임스페이스 접속 해제");
      // 클라이언트가 현재 요청을 하기 전에 방문했던 페이지의 URL을 나타내는 헤더입니다.
      const { referer } = socket.request.headers;
      const roomId = new URL(referer).pathname.split("/").at(-1);
      // 이 부분은 현재 네임스페이스 내에 존재하는 모든 '룸'의 정보를 담고 있습니다. 즉, 서버에 연결된 클라이언트들이 참여하고 있는 여러 방(룸)의 상태를 객체 형태로 보여줍니다.
      // chat.adapter.rooms

      // 접속 해제 시에는 현재 방의 사람 수를 구해서 참여자 수가 0명이면 방을 제거하는 HTTP 요청을 보냅니다. socket.adapter.rooms.get(방 아이디)에 참여 중인 소켓 정보가 들어 있습니다. 참여자 수가 0명이 아니면 방에 남아 있는 참여자에게 퇴장했다는 데이터를 보냅니다.
      const currentRoom = chat.adapter.rooms.get(roomId);
      const userCount = currentRoom?.size || 0;
      if (userCount === 0) {
        await removeRoom(roomId);
        // 이벤트가 너무 빠르게 또는 동기적으로 호출되어 네트워크 또는 이벤트 처리 과정에서 충돌이 발생할 수 있기 때문입니다.setTimeout을 사용하여 약간의 지연을 주면, 이벤트가 안정적으로 처리될 수 있도록 도와줍니다.
        setTimeout(() => {
          room.emit("removeRoom", roomId);
        }, 2_000);
        console.log("방 제거 요청 성공");
      } else {
        socket.to(roomId).emit("exit", {
          user: "system",
          chat: `${socket.request.session.color}님이 퇴장하셨습니다.`,
        });
      }
    });
  });
};
