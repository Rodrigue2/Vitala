import qrcode
import sys
import io

# Forcer l'encodage UTF-8 pour la sortie standard sur Windows
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

def print_qr(url):
    qr = qrcode.QRCode()
    qr.add_data(url)
    qr.make(fit=True)
    
    print(f"\nScan this QR code with Expo Go on your phone:\nURL: {url}\n")
    qr.print_ascii(invert=True)

if __name__ == "__main__":
    expo_url = "exp://192.168.100.7:8081"
    print_qr(expo_url)
