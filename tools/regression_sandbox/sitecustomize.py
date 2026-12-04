"""Restricao de rede carregada somente pelos subprocessos de teste C0-10.

Nao e um firewall: limita chamadas Python de socket/DNS a loopback. Os testes
de FTP locais e o socket interno do asyncio continuam funcionando.
"""
import socket

_connect = socket.socket.connect
_connect_ex = socket.socket.connect_ex
_getaddrinfo = socket.getaddrinfo
_sendto = socket.socket.sendto


def _local(address):
    return isinstance(address, tuple) and address[0] in {"127.0.0.1", "::1"}


def _guarded_connect(sock, address):
    if not _local(address):
        raise OSError("Rede externa bloqueada para testes de regressao")
    return _connect(sock, address)


def _guarded_connect_ex(sock, address):
    if not _local(address):
        raise OSError("Rede externa bloqueada para testes de regressao")
    return _connect_ex(sock, address)


def _guarded_getaddrinfo(host, *args, **kwargs):
    if host not in {"127.0.0.1", "::1", None}:
        raise OSError("Resolucao externa bloqueada para testes de regressao")
    return _getaddrinfo(host, *args, **kwargs)


def _guarded_sendto(sock, data, *args):
    if not args or not _local(args[-1]):
        raise OSError("Datagrama externo bloqueado para testes de regressao")
    return _sendto(sock, data, *args)


socket.socket.connect = _guarded_connect
socket.socket.connect_ex = _guarded_connect_ex
socket.getaddrinfo = _guarded_getaddrinfo
socket.socket.sendto = _guarded_sendto
