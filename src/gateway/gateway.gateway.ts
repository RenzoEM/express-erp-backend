import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private repartidoresConectados = new Map<string, string>();

  handleConnection(client: Socket) {
    console.log(`Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.repartidoresConectados.forEach((socketId, repartidorId) => {
      if (socketId === client.id) {
        this.repartidoresConectados.delete(repartidorId);
        this.server.emit('repartidor_desconectado', { repartidorId });
      }
    });
  }

  @SubscribeMessage('identificar')
  handleIdentificar(
    @MessageBody() data: { repartidorId: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.repartidoresConectados.set(data.repartidorId, client.id);
    void client.join(`repartidor_${data.repartidorId}`);
    console.log(`Repartidor ${data.repartidorId} identificado`);
  }

  @SubscribeMessage('ubicacion')
  handleUbicacion(
    @MessageBody()
    data: {
      repartidorId: string;
      latitud: number;
      longitud: number;
      velocidadKmh?: number;
      rutaId?: string;
    },
  ) {
    // Emitir a todos los admins conectados
    this.server.emit('ubicacion_actualizada', {
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  @SubscribeMessage('estado_pedido')
  handleEstadoPedido(
    @MessageBody()
    data: {
      pedidoId: string;
      estado: string;
      repartidorId: string;
    },
  ) {
    this.server.emit('pedido_actualizado', {
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  // Método para emitir desde otros servicios
  emitirActualizacion(evento: string, data: unknown) {
    this.server.emit(evento, data);
  }
}
