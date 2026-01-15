import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

// ------ COMPANY_ADMIN Dashboard - İçerideki kişi sayısı anlık olarak gösterilecek ------

@WebSocketGateway({
  cors: { origin: '*' }, // Geliştirme aşamasında her yerden erişime izin ver
  namespace: 'stats',
})
export class MemberGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`Client bağlandı: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client ayrıldı: ${client.id}`);
  }

  // Admin panele girdiğinde kendi tenant odasına katılır
  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() tenantId: string,
  ) {
    client.join(`tenant_${tenantId}`);
    console.log(`Client ${client.id}, tenant_${tenantId} odasına katıldı.`);
  }

  // Kişi sayısı değiştiğinde bu fonksiyonu çağıracağız
  emitInsideCount(tenantId: string, count: number) {
    this.server.to(`tenant_${tenantId}`).emit('insideCountUpdated', {
      insideCount: count,
    });
  }
}
