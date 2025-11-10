#!/bin/bash
# Script to install Office Add-in development certificate on Fedora
# This fixes the certificate installation issue on Fedora Linux

CERT_DIR="$HOME/.office-addin-dev-certs"
CA_CERT="$CERT_DIR/ca.crt"
FEDORA_CERT_DIR="/etc/pki/ca-trust/source/anchors"

echo "Installing Office Add-in development certificate for Fedora..."

# Check if certificate exists
if [ ! -f "$CA_CERT" ]; then
    echo "Error: Certificate not found at $CA_CERT"
    echo "Please run 'npm run dev-server' first to generate the certificate."
    exit 1
fi

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "This script needs sudo privileges to install the certificate."
    echo "Please run: sudo $0"
    exit 1
fi

# Copy certificate to Fedora's certificate directory
if [ -d "$FEDORA_CERT_DIR" ]; then
    cp "$CA_CERT" "$FEDORA_CERT_DIR/office-addin-dev-certs-ca.crt"
    echo "Certificate copied to $FEDORA_CERT_DIR"
    
    # Update trust store
    update-ca-trust
    echo "Certificate trust store updated."
    echo ""
    echo "Certificate installed successfully!"
    echo "You may need to restart your browser for the changes to take effect."
else
    echo "Error: Certificate directory $FEDORA_CERT_DIR does not exist."
    exit 1
fi

