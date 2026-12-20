package com.alix.app;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.security.SecureRandom;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/**
 * Minimal persistent WebSocket client for the ALIX realtime channel.
 *
 * The Android shell cannot rely on the WebView socket when the app is in the
 * background, so CallService keeps this connection open to receive call events
 * ({@code /api/realtime}) without polling every few seconds. It sends a text
 * ping every 25s, detects stale connections by read timeout, and reconnects
 * with exponential backoff and jitter. Plain Java only (no third-party deps).
 */
final class RealtimeSocket {

    interface Listener {
        void onOpen();
        void onMessage(String text);
        void onClosed();
    }

    interface CookieSource {
        String cookie();
    }

    private static final int CONNECT_TIMEOUT_MS = 12000;
    private static final int READ_TIMEOUT_MS = 70000;
    private static final int PING_MS = 25000;
    private static final int MAX_BACKOFF_MS = 30000;

    private final String host;
    private final int port;
    private final String path;
    private final boolean tls;
    private final CookieSource cookies;
    private final Listener listener;
    private final SecureRandom random = new SecureRandom();

    private volatile boolean running;
    private volatile Socket socket;
    private volatile OutputStream out;
    private volatile boolean open;
    private Thread loopThread;
    private Thread pingThread;

    RealtimeSocket(String host, int port, String path, boolean tls,
                   CookieSource cookies, Listener listener) {
        this.host = host;
        this.port = port;
        this.path = path;
        this.tls = tls;
        this.cookies = cookies;
        this.listener = listener;
    }

    void start() {
        if (running) return;
        running = true;
        loopThread = new Thread(this::runLoop, "alix-realtime");
        loopThread.setDaemon(true);
        loopThread.start();
    }

    void stop() {
        running = false;
        open = false;
        closeSocket();
        if (pingThread != null) {
            pingThread.interrupt();
            pingThread = null;
        }
    }

    boolean isOpen() {
        return open;
    }

    private void runLoop() {
        int attempt = 0;
        while (running) {
            try {
                connectOnce();
                attempt = 0;
                readLoop();
            } catch (Exception ignored) {
                /* reconnect below */
            }
            boolean wasOpen = open;
            open = false;
            closeSocket();
            if (wasOpen) listener.onClosed();
            if (!running) break;
            long base = Math.min(MAX_BACKOFF_MS, (long) (1000 * Math.pow(1.8, attempt)));
            long delay = base + (long) (random.nextDouble() * base * 0.3);
            attempt++;
            try {
                Thread.sleep(delay);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                break;
            }
        }
    }

    private void connectOnce() throws IOException {
        Socket raw;
        if (tls) {
            SSLSocket ssl = (SSLSocket) SSLSocketFactory.getDefault().createSocket();
            ssl.connect(new InetSocketAddress(host, port), CONNECT_TIMEOUT_MS);
            ssl.startHandshake();
            raw = ssl;
        } else {
            raw = new Socket();
            raw.connect(new InetSocketAddress(host, port), CONNECT_TIMEOUT_MS);
        }
        raw.setSoTimeout(READ_TIMEOUT_MS);
        raw.setTcpNoDelay(true);
        socket = raw;
        out = raw.getOutputStream();
        BufferedInputStream in = new BufferedInputStream(raw.getInputStream());

        String key = randomKey();
        String cookie = cookies == null ? "" : cookies.cookie();
        StringBuilder req = new StringBuilder();
        req.append("GET ").append(path).append(" HTTP/1.1\r\n");
        req.append("Host: ").append(host).append("\r\n");
        req.append("Upgrade: websocket\r\n");
        req.append("Connection: Upgrade\r\n");
        req.append("Sec-WebSocket-Key: ").append(key).append("\r\n");
        req.append("Sec-WebSocket-Version: 13\r\n");
        req.append("User-Agent: ALIXAndroid\r\n");
        if (cookie != null && !cookie.isEmpty()) {
            req.append("Cookie: ").append(cookie).append("\r\n");
        }
        req.append("\r\n");
        out.write(req.toString().getBytes("UTF-8"));
        out.flush();

        String status = readHttpHead(in);
        if (status == null || !status.contains(" 101 ")) {
            throw new IOException("realtime upgrade failed: " + status);
        }
        open = true;
        listener.onOpen();
        startPing();
    }

    private String readHttpHead(InputStream in) throws IOException {
        ByteArrayOutputStream head = new ByteArrayOutputStream();
        int matched = 0;
        int b;
        while ((b = in.read()) != -1) {
            head.write(b);
            if ((matched == 0 || matched == 2) && b == '\r') matched++;
            else if ((matched == 1 || matched == 3) && b == '\n') matched++;
            else matched = 0;
            if (matched == 4) break;
            if (head.size() > 16384) throw new IOException("realtime handshake too large");
        }
        String text = head.toString("UTF-8");
        int lineEnd = text.indexOf("\r\n");
        return lineEnd > 0 ? text.substring(0, lineEnd) : text;
    }

    private void startPing() {
        if (pingThread != null && pingThread.isAlive()) return;
        pingThread = new Thread(() -> {
            while (running && open) {
                try {
                    Thread.sleep(PING_MS);
                } catch (InterruptedException e) {
                    return;
                }
                if (!running || !open) return;
                try {
                    sendFrame(1, "ping".getBytes("UTF-8"));
                } catch (Exception e) {
                    closeSocket();
                    return;
                }
            }
        }, "alix-realtime-ping");
        pingThread.setDaemon(true);
        pingThread.start();
    }

    private void readLoop() throws IOException {
        InputStream in = socket.getInputStream();
        ByteArrayOutputStream fragments = new ByteArrayOutputStream();
        boolean inText = false;
        while (running && open) {
            int b0;
            try {
                b0 = in.read();
            } catch (SocketTimeoutException timeout) {
                // No frames (not even a pong) for over a minute: stale link.
                throw new IOException("realtime read timeout");
            }
            if (b0 == -1) throw new IOException("realtime closed");
            boolean fin = (b0 & 0x80) != 0;
            int opcode = b0 & 0x0F;
            int b1 = in.read();
            if (b1 == -1) throw new IOException("realtime closed");
            boolean masked = (b1 & 0x80) != 0;
            long len = b1 & 0x7F;
            if (len == 126) {
                len = ((long) readByte(in) << 8) | readByte(in);
            } else if (len == 127) {
                len = 0;
                for (int i = 0; i < 8; i++) len = (len << 8) | readByte(in);
            }
            if (len < 0 || len > 4 * 1024 * 1024) throw new IOException("realtime frame too large");
            byte[] mask = new byte[4];
            if (masked) readFully(in, mask);
            byte[] payload = new byte[(int) len];
            readFully(in, payload);
            if (masked) {
                for (int i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
            }

            if (opcode == 8) {
                throw new IOException("realtime close frame");
            } else if (opcode == 9) {
                sendFrame(10, payload);
            } else if (opcode == 10) {
                /* pong: keeps the read timeout fresh */
            } else if (opcode == 1 || opcode == 0) {
                if (opcode == 1) {
                    fragments.reset();
                    inText = true;
                }
                if (inText) {
                    fragments.write(payload);
                    if (fin) {
                        inText = false;
                        String text = fragments.toString("UTF-8");
                        if ("pong".equals(text)) continue;
                        listener.onMessage(text);
                    }
                }
            }
        }
    }

    private int readByte(InputStream in) throws IOException {
        int b = in.read();
        if (b == -1) throw new IOException("realtime closed");
        return b;
    }

    private void readFully(InputStream in, byte[] buffer) throws IOException {
        int off = 0;
        while (off < buffer.length) {
            int n = in.read(buffer, off, buffer.length - off);
            if (n == -1) throw new IOException("realtime closed");
            off += n;
        }
    }

    private void sendFrame(int opcode, byte[] payload) throws IOException {
        OutputStream stream = out;
        if (stream == null) throw new IOException("realtime not connected");
        ByteArrayOutputStream frame = new ByteArrayOutputStream();
        frame.write(0x80 | (opcode & 0x0F));
        int len = payload.length;
        if (len < 126) {
            frame.write(0x80 | len);
        } else if (len < 65536) {
            frame.write(0x80 | 126);
            frame.write((len >> 8) & 0xFF);
            frame.write(len & 0xFF);
        } else {
            frame.write(0x80 | 127);
            long l = len;
            for (int i = 7; i >= 0; i--) frame.write((int) ((l >> (8 * i)) & 0xFF));
        }
        byte[] mask = new byte[4];
        random.nextBytes(mask);
        frame.write(mask, 0, 4);
        for (int i = 0; i < payload.length; i++) {
            frame.write(payload[i] ^ mask[i & 3]);
        }
        synchronized (this) {
            stream.write(frame.toByteArray());
            stream.flush();
        }
    }

    private void closeSocket() {
        Socket s = socket;
        socket = null;
        out = null;
        if (s != null) {
            try {
                s.close();
            } catch (Exception ignored) {
                /* already closed */
            }
        }
    }

    private String randomKey() {
        byte[] bytes = new byte[16];
        random.nextBytes(bytes);
        return base64(bytes);
    }

    /** Tiny base64 encoder so this class works on Android 7 as well as the JVM. */
    private static String base64(byte[] data) {
        final String alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < data.length; i += 3) {
            int b0 = data[i] & 0xFF;
            int b1 = i + 1 < data.length ? data[i + 1] & 0xFF : 0;
            int b2 = i + 2 < data.length ? data[i + 2] & 0xFF : 0;
            out.append(alphabet.charAt(b0 >> 2));
            out.append(alphabet.charAt(((b0 & 3) << 4) | (b1 >> 4)));
            out.append(i + 1 < data.length ? alphabet.charAt(((b1 & 15) << 2) | (b2 >> 6)) : '=');
            out.append(i + 2 < data.length ? alphabet.charAt(b2 & 63) : '=');
        }
        return out.toString();
    }
}
