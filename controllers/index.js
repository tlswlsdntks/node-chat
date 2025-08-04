const Room = require("../schemas/room");
const Chat = require("../schemas/chat");
const { removeRoom: removeRoomService } = require("../services");

exports.renderMain = async (req, res, next) => {
  console.log(req.signedCookies);
  try {
    const rooms = await Room.find({});
    res.render("main", { rooms, title: "GIF 채팅방" });
  } catch (err) {
    console.error(err);
    next(err);
  }
};

exports.renderRoom = (req, res) => {
  res.render("room", { title: "GIF 채팅방 생성" });
};

exports.createRoom = async (req, res, next) => {
  try {
    const newRoom = await Room.create({
      title: req.body.title,
      max: req.body.max,
      owner: req.session.color,
      password: req.body.password,
    });

    // app.set('io', io)로 저장했던 io 객체를 req.app.get('io')로 가져옵니다.
    const io = req.app.get("io");
    // io.of('/room').emit 메서드는 /room 네임스페이스에 연결한 모든 클라이언트에게 데이터를 보내는 메서드입니다.
    io.of("/room").emit("newRoom", newRoom);

    // req.body.password가 존재한다면, 해당 비밀번호를 쿼리 파라미터로 포함하여 특정 방(room) 페이지로 이동하게 됩니다.
    if (req.body.password) {
      res.redirect(`/room/${newRoom._id}?password=${req.body.password}`);
    } else {
      res.redirect(`/room/${newRoom._id}`);
    }
  } catch (err) {
    console.error(err);
    next(err);
  }
};

exports.enterRoom = async (req, res, next) => {
  try {
    // 렌더링 전에 방이 존재하는지, 비밀방일 경우에는 비밀번호가 맞는지, 허용 인원이 초과하지는 않았는지 검사합니다.
    const room = await Room.findOne({ _id: req.params.id });
    if (!room) {
      return res.redirect("/?error=존재하지 않는 방입니다.");
    }
    if (room.password && room.password !== req.query.password) {
      return res.redirect("/?error=비밀번호가 틀렸습니다.");
    }

    // io.of('/chat').adapter.rooms에 방 목록이 들어 있습니다. io.of('/chat').adapter.rooms[req.params.id]를 하면 해당방의 소켓 목록이 나옵니다. 이것으로 소켓의 수를 세서 참가 인원의 수를 알아낼 수 있습니다.
    const io = req.app.get("io");
    const { rooms } = io.of("/chat").adapter;
    console.log(rooms, rooms.get(req.params.id));
    if (room.max <= rooms.get(req.params.id)?.size) {
      return res.redirect("/?error=허용 인원이 초과하였습니다.");
    }

    // 방 접속 시 기존 채팅 내역을 불러오도록 수정합니다. 방 접속 시에는 DB로부터 채팅 내역을 가져오고, 접속 후에는 웹 소켓으로 새로운 채팅 메시지를 받습니다.
    const chats = await Chat.find({ room: room._id }).sort("createdAt");

    return res.render("chat", {
      room,
      title: room.title,
      chats,
      user: req.session.color,
    });
  } catch (err) {
    console.error(err);
    next(err);
  }
};

exports.removeRoom = async (req, res, next) => {
  try {
    // 채팅방과 채팅 내역을 삭제합니다.
    removeRoomService(req.parms.id);
    res.send("ok");
  } catch (err) {
    console.error(err);
    next(err);
  }
};

exports.sendChat = async (req, res, next) => {
  try {
    // 채팅을 데이터베이스에 저장한 후 io.of('/chat').to(방 아이디).emit으로 같은 방에 들어 있는 소켓들에게 메시지 데이터를 전송합니다.
    const chat = await Chat.create({
      room: req.params.id,
      user: req.session.color,
      chat: req.body.chat,
    });
    req.app.get("io").of("/chat").to(req.params.id).emit("chat", chat);
    res.send("ok");
  } catch (err) {
    console.log(err);
    next(err);
  }
};

exports.sendGif = async (req, res, next) => {
  console.log(req.file);
  try {
    // 업로드된 후에는 내용을 저장하고, 방의 모든 소켓에게 채팅 데이터를 보냅니다.
    const chat = await Chat.create({
      room: req.params.id,
      user: req.session.color,
      gif: req.file.filename,
    });
    req.app.get("io").of("/chat").to(req.params.id).emit("chat", chat);
    res.send("ok");
  } catch (err) {
    console.error(err);
    next(err);
  }
};
