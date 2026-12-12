import { Head, Link } from '@inertiajs/react';
import { login } from '@/routes';

export default function Register() {
    return (
        <>
            <Head title="Pendaftaran Dinonaktifkan" />
            <div className="flex flex-col items-center gap-4 text-center">
                <p className="text-sm text-muted-foreground">
                    Pendaftaran akun baru saat ini dinonaktifkan oleh
                    administrator.
                </p>
                <Link
                    href={login()}
                    className="inline-flex h-11 w-full items-center justify-center rounded-full bg-espresso text-sm font-semibold text-cream shadow-md transition-all hover:bg-caramel-dark dark:bg-caramel dark:text-white"
                >
                    Kembali ke Halaman Login
                </Link>
            </div>
        </>
    );
}

Register.layout = {
    title: 'Pendaftaran Dinonaktifkan',
    description: 'Silakan masuk menggunakan akun admin yang telah terdaftar',
};
