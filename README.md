# code-static-apt-cors

```sh
deno run --allow-net --allow-read=cert.pem,key.pem proxy.ts
```

https:
```sh
openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -sha256 -days 365 -nodes -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```
or
```sh
mkcert -install
mkcert -key-file key.pem -cert-file cert.pem localhost 127.0.0.1
```
